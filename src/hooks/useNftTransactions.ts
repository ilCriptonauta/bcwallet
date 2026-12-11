import { 
  Address, 
  Token, 
  TokenTransfer, 
  Transaction,
  TransactionsFactoryConfig, 
  TransferTransactionsFactory, 
  TokenManagementTransactionsFactory
} from '@multiversx/sdk-core';
import { signAndSendTransactions, type NormalizedNft } from '@/helpers';
import {
  getOOXClient,
  parseNftIdentifier,
  normalizePriceInput,
  parseAmount,
  deadlineFromDays,
  type BulkListItem,
  type ListParams,
  type SellListingOptions,
} from '@/lib/oox';

interface UseNftTransactionsProps {
  walletAddress: string | null;
  network: any;
  setItems: React.Dispatch<React.SetStateAction<NormalizedNft[]>>;
  OOX_PAYMENT_TOKENS: any[];
  OOX_CONTRACT_ADDRESS: string;
}

const MULTIVERSX_BURN_ADDRESS = 'erd1deaddeaddeaddeaddeaddeaddeaddeaddeaddeaddeaddeaddeaqtv0gag';

async function checkHasNftBurnRole(
  apiAddress: string | undefined,
  collection: string,
  walletAddress: string
): Promise<boolean> {
  if (!apiAddress || !collection || !walletAddress) return false;
  try {
    const res = await fetch(`${apiAddress}/collections/${encodeURIComponent(collection)}`, {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return false;
    const data = await res.json();
    const roles: Array<{ address?: string; roles?: string[] }> = Array.isArray(data?.roles) ? data.roles : [];
    return roles.some(
      (entry) =>
        entry.address === walletAddress &&
        Array.isArray(entry.roles) &&
        entry.roles.includes('ESDTRoleNFTBurn')
    );
  } catch {
    return false;
  }
}

export function useNftTransactions({
  walletAddress,
  network,
  setItems,
  OOX_PAYMENT_TOKENS,
  OOX_CONTRACT_ADDRESS
}: UseNftTransactionsProps) {

  const handleSendNft = async (
    nftToSend: NormalizedNft, 
    recipient: string, 
    sendQuantity: string,
    onSuccess?: () => void
  ) => {
    if (!walletAddress) return;

    try {
      // 1. Resolve recipient address and herotags
      const cleanRecipient = recipient.trim().replace(/^@/, '').replace(/\.elrond$/, '');

      let recipientAddr: Address;

      if (cleanRecipient.startsWith('erd1') && cleanRecipient.length === 62) {
        try {
          recipientAddr = new Address(cleanRecipient);
        } catch {
          throw new Error('Invalid ERD address format.');
        }
      } else {
        // Resolve herotag
        const response = await fetch(`${network.apiAddress}/usernames/${cleanRecipient}`);
        if (!response.ok) {
          throw new Error(`Herotag "${cleanRecipient}" not found on MultiversX.`);
        }
        const herotagData = await response.json();
        if (!herotagData.address) {
          throw new Error(`Could not resolve address for herotag "${cleanRecipient}".`);
        }
        recipientAddr = new Address(herotagData.address);
      }

      // 2. Build Transaction
      const factoryConfig = new TransactionsFactoryConfig({ chainID: network.chainId });
      const factory = new TransferTransactionsFactory({ config: factoryConfig });

      const lastDashIndex = nftToSend.identifier.lastIndexOf('-');
      if (lastDashIndex === -1) throw new Error("Invalid NFT identifier format.");

      const collection = nftToSend.identifier.substring(0, lastDashIndex);
      const nonce = parseInt(nftToSend.identifier.substring(lastDashIndex + 1), 16);

      const transfer = new TokenTransfer({
        token: new Token({ identifier: collection, nonce: BigInt(nonce) }),
        amount: BigInt(nftToSend.type === 'NFT' ? 1 : sendQuantity)
      });

      const txPromise = factory.createTransactionForESDTTokenTransfer(
        new Address(walletAddress),
        {
          receiver: recipientAddr,
          tokenTransfers: [transfer],
        }
      );

      const tx = await txPromise;
      const minSingleTransferGas = 1_500_000n + BigInt(tx.data.length) * 1_500n;
      if (tx.gasLimit < minSingleTransferGas) {
        tx.gasLimit = minSingleTransferGas;
      }

      await signAndSendTransactions({
        transactions: [Transaction.newFromPlainObject(tx.toPlainObject())],
        transactionsDisplayInfo: {
          processingMessage: `Sending ${sendQuantity} edition(s) of ${nftToSend.name}...`,
          errorMessage: 'Failed to send Asset.',
          successMessage: 'Asset sent successfully!'
        }
      });

      // 4. Optimistic UI Updates
      const sentId = nftToSend.identifier;
      const sentAmountRaw = parseInt(sendQuantity, 10);
      const sentAmount = isNaN(sentAmountRaw) ? 1 : sentAmountRaw;

      const updateList = (prev: NormalizedNft[]) => {
        return prev.map(n => {
          if (n.identifier === sentId) {
            const currentBalance = parseInt(n.balance || '1', 10);
            if (currentBalance > sentAmount) {
              return { ...n, balance: (currentBalance - sentAmount).toString() };
            }
            return null; // Remove if balance becomes 0
          }
          return n;
        }).filter((n): n is NormalizedNft => n !== null);
      };

      setItems(prev => updateList(prev));
      onSuccess?.();

    } catch (err: unknown) {
      console.error('Failed to send NFT:', err);
      let message = err instanceof Error ? err.message : 'Check if the address or herotag is valid.';
      if (message.includes("invalid signature")) {
        message = "Signature failed. This could be due to a nonce mismatch or wrong network. Please try again or refresh the page.";
      }
      alert(`Error: ${message}`);
    }
  };

  const handleBurnNft = async (
    nftToBurn: NormalizedNft, 
    burnQuantity: string,
    onSuccess?: () => void
  ) => {
    if (!walletAddress) return;

    try {
      const factoryConfig = new TransactionsFactoryConfig({ chainID: network.chainId });

      const lastDashIndex = nftToBurn.identifier.lastIndexOf('-');
      if (lastDashIndex === -1) throw new Error("Invalid NFT identifier format.");

      const collection = nftToBurn.identifier.substring(0, lastDashIndex);
      const nonce = parseInt(nftToBurn.identifier.substring(lastDashIndex + 1), 16);
      const qty = nftToBurn.type === 'NFT' ? 1 : (parseInt(burnQuantity, 10) || 1);

      const canProtocolBurn = await checkHasNftBurnRole(network?.apiAddress, collection, walletAddress);
      let tx: Transaction;

      if (canProtocolBurn) {
        const factory = new TokenManagementTransactionsFactory({ config: factoryConfig });
        tx = await factory.createTransactionForBurningQuantity(
          new Address(walletAddress),
          {
            tokenIdentifier: collection,
            tokenNonce: BigInt(nonce),
            quantity: BigInt(qty),
          }
        );
        tx.gasLimit = 10_000_000n;
      } else {
        // Without ESDTRoleNFTBurn on the collection, permanently burn by transferring to the standard dead address
        const transferFactory = new TransferTransactionsFactory({ config: factoryConfig });
        const transfer = new TokenTransfer({
          token: new Token({ identifier: collection, nonce: BigInt(nonce) }),
          amount: BigInt(qty),
        });
        tx = await transferFactory.createTransactionForESDTTokenTransfer(
          new Address(walletAddress),
          {
            receiver: Address.newFromBech32(MULTIVERSX_BURN_ADDRESS),
            tokenTransfers: [transfer],
          }
        );
        const minGas = 1_500_000n + BigInt(tx.data.length) * 1_500n;
        if (tx.gasLimit < minGas) {
          tx.gasLimit = minGas;
        }
      }

      await signAndSendTransactions({
        transactions: [Transaction.newFromPlainObject(tx.toPlainObject())],
        transactionsDisplayInfo: {
          processingMessage: `Burning ${qty} edition(s) of ${nftToBurn.name}...`,
          errorMessage: 'Failed to burn Asset.',
          successMessage: 'Asset burned successfully!'
        }
      });

      // 3. Optimistic UI Updates
      const burnedId = nftToBurn.identifier;
      const burnedAmountRaw = parseInt(burnQuantity, 10);
      const burnedAmount = isNaN(burnedAmountRaw) ? 1 : burnedAmountRaw;

      const updateList = (prev: NormalizedNft[]) => {
        return prev.map(n => {
          if (n.identifier === burnedId) {
            const currentBalance = parseInt(n.balance || '1', 10);
            if (currentBalance > burnedAmount) {
              return { ...n, balance: (currentBalance - burnedAmount).toString() };
            }
            return null; // Remove if balance becomes 0
          }
          return n;
        }).filter((n): n is NormalizedNft => n !== null);
      };

      setItems(prev => updateList(prev));
      onSuccess?.();

    } catch (err: unknown) {
      console.error('Failed to burn NFT:', err);
      const message = err instanceof Error ? err.message : 'Check balance and try again.';
      alert(`Error: ${message}`);
    }
  };

  const handleSellNft = async (
    nftToSell: NormalizedNft, 
    sellPrice: string, 
    sellQuantity: string, 
    selectedPaymentToken: string,
    onSuccess?: () => void,
    options?: SellListingOptions
  ) => {
    if (!walletAddress) return;

    try {
      const mode = options?.mode ?? 'fixed';
      const tokenConfig = OOX_PAYMENT_TOKENS.find(t => t.identifier === selectedPaymentToken);
      const decimals = tokenConfig?.decimals ?? 18;
      const ticker = tokenConfig?.ticker ?? selectedPaymentToken.split('-')[0];
      const minBidAtomic = parseAmount(normalizePriceInput(sellPrice), decimals);
      if (minBidAtomic <= 0n) {
        throw new Error(mode === 'auction' ? 'Starting bid must be greater than 0.' : 'Listing price must be greater than 0.');
      }

      const { collection, nftNonce } = parseNftIdentifier(nftToSell.identifier);
      const finalQuantity = nftToSell.type === 'NFT' ? 1n : BigInt(parseInt(sellQuantity, 10) || 1);
      const oox = getOOXClient(network?.chainId, OOX_CONTRACT_ADDRESS);
      const nowSec = Math.floor(Date.now() / 1000);

      let maxBidAtomic = minBidAtomic;
      let minBidDiffAtomic: bigint | undefined;
      let deadline = options?.deadline ?? deadlineFromDays(30);
      let startTime: number | undefined;
      let sftOnePerPayment: boolean | undefined;

      if (mode === 'auction') {
        // Buy Now price is optional; 0n means pure auction without instant buy-now
        const cleanBuyNow = options?.buyNowPrice ? normalizePriceInput(options.buyNowPrice) : '';
        if (cleanBuyNow) {
          maxBidAtomic = parseAmount(cleanBuyNow, decimals);
          if (maxBidAtomic <= minBidAtomic) {
            throw new Error('Buy Now price must be strictly higher than the starting bid.');
          }
        } else {
          maxBidAtomic = 0n;
        }

        // Minimum bid increment (optional)
        const cleanMinDiff = options?.minBidDiff ? normalizePriceInput(options.minBidDiff) : '';
        if (cleanMinDiff) {
          minBidDiffAtomic = parseAmount(cleanMinDiff, decimals);
          if (minBidDiffAtomic < 0n) {
            throw new Error('Minimum bid increment cannot be negative.');
          }
        }

        // Optional scheduled start time
        if (options?.startTime !== undefined) {
          if (options.startTime <= nowSec) {
            throw new Error('Scheduled start time must be in the future.');
          }
          startTime = options.startTime;
        }

        // Validate deadline
        if (!options?.deadline || options.deadline <= nowSec) {
          throw new Error('Auction end time must be in the future.');
        }
        if (startTime !== undefined && options.deadline <= startTime) {
          throw new Error('Auction end time must be after the scheduled start time.');
        }
        deadline = options.deadline;

        // OOX contract requires sftOnePerPayment = false for auctions (sold as a lot)
        sftOnePerPayment = false;
      }

      const listParams: ListParams = {
        sender: walletAddress,
        nfts: [{ collection, nftNonce, quantity: finalQuantity }],
        minBid: minBidAtomic,
        maxBid: maxBidAtomic,
        paymentToken: selectedPaymentToken,
        deadline,
        ...(minBidDiffAtomic !== undefined ? { minBidDiff: minBidDiffAtomic } : {}),
        ...(startTime !== undefined ? { startTime } : {}),
        ...(sftOnePerPayment !== undefined ? { sftOnePerPayment } : {}),
      };

      let transactions: Transaction[];
      try {
        transactions = await oox.prepareListing(listParams);
      } catch (prepErr: unknown) {
        // Re-throw explicit payment token rejection; fall back to local ABI builder on transient API/network errors
        if (prepErr instanceof Error && prepErr.message.includes('not accepted by the marketplace')) {
          throw prepErr;
        }
        transactions = await oox.tx.list(listParams);
      }

      const actionVerb = mode === 'auction' ? 'Starting auction for' : 'Listing';
      const priceSummary = mode === 'auction'
        ? `starting at ${sellPrice} ${ticker}${options?.buyNowPrice ? ` (Buy Now: ${options.buyNowPrice} ${ticker})` : ''}`
        : `for ${sellPrice} ${ticker}`;

      await signAndSendTransactions({
        transactions: transactions.map((tx) => Transaction.newFromPlainObject(tx.toPlainObject())),
        transactionsDisplayInfo: {
          processingMessage: `${actionVerb} ${sellQuantity} edition(s) of ${nftToSell.name} ${priceSummary}...`,
          errorMessage: mode === 'auction' ? 'Failed to start auction.' : 'Failed to list Asset.',
          successMessage: mode === 'auction' ? 'Auction started successfully!' : 'Asset listed successfully!'
        }
      });

      // Optimistic UI Update
      const listedId = nftToSell.identifier;
      const listedAmountRaw = parseInt(sellQuantity, 10);
      const listedAmount = isNaN(listedAmountRaw) ? 1 : listedAmountRaw;

      const updateList = (prev: NormalizedNft[]) => {
        return prev.map(n => {
          if (n.identifier === listedId) {
            const currentBalance = parseInt(n.balance || '1', 10);
            if (currentBalance > listedAmount) {
              return { ...n, balance: (currentBalance - listedAmount).toString() };
            }
            return null; // Remove if balance becomes 0
          }
          return n;
        }).filter((n): n is NormalizedNft => n !== null);
      };

      setItems(prev => updateList(prev));
      onSuccess?.();

    } catch (err: unknown) {
      console.error('Failed to sell NFT:', err);
      const message = err instanceof Error ? err.message : 'Check balance and try again.';
      alert(`Error: ${message}`);
    }
  };

  const handleSellMultipleNfts = async (
    nftsToSell: { nft: NormalizedNft; price: string; quantity: string }[],
    selectedPaymentToken: string,
    onSuccess?: () => void
  ) => {
    if (!walletAddress || nftsToSell.length === 0) return;

    try {
      const tokenConfig = OOX_PAYMENT_TOKENS.find(t => t.identifier === selectedPaymentToken);
      const decimals = tokenConfig?.decimals ?? 18;
      const deadline = deadlineFromDays(30);
      const oox = getOOXClient(network?.chainId, OOX_CONTRACT_ADDRESS);

      const bulkItems: BulkListItem[] = [];
      for (const item of nftsToSell) {
        const priceAtomic = parseAmount(normalizePriceInput(item.price), decimals);
        if (priceAtomic <= 0n) {
          throw new Error(`Invalid price for ${item.nft.name}.`);
        }
        const { collection, nftNonce } = parseNftIdentifier(item.nft.identifier);
        const finalQuantity = item.nft.type === 'NFT' ? 1n : BigInt(parseInt(item.quantity, 10) || 1);
        bulkItems.push({
          collection,
          nftNonce,
          quantity: finalQuantity,
          minBid: priceAtomic,
          maxBid: priceAtomic,
        });
      }

      if (bulkItems.length === 0) return;

      const firstPrice = bulkItems[0].minBid;
      const allSamePrice = bulkItems.every(i => i.minBid === firstPrice);

      let transactions: Transaction[];
      if (allSamePrice) {
        const listParams = {
          sender: walletAddress,
          nfts: bulkItems.map(({ collection, nftNonce, quantity }) => ({ collection, nftNonce, quantity })),
          minBid: firstPrice,
          maxBid: firstPrice,
          paymentToken: selectedPaymentToken,
          deadline,
        };
        try {
          transactions = await oox.prepareListing(listParams);
        } catch (prepErr: unknown) {
          if (prepErr instanceof Error && prepErr.message.includes('not accepted by the marketplace')) {
            throw prepErr;
          }
          transactions = await oox.tx.list(listParams);
        }
      } else {
        // Validate payment token against OOX config when reachable, without blocking on transient API failures
        try {
          const config = await oox.api.getConfig();
          if (config.paymentTokens.length && !config.paymentTokens.includes(selectedPaymentToken)) {
            throw new Error(`Payment token ${selectedPaymentToken} is not accepted by the marketplace`);
          }
        } catch (configErr: unknown) {
          if (configErr instanceof Error && configErr.message.includes('not accepted by the marketplace')) {
            throw configErr;
          }
        }

        transactions = await oox.tx.bulkList({
          sender: walletAddress,
          items: bulkItems,
          paymentToken: selectedPaymentToken,
          deadline,
        });
      }

      if (transactions.length === 0) return;

      await signAndSendTransactions({
        transactions: transactions.map((tx) => Transaction.newFromPlainObject(tx.toPlainObject())),
        transactionsDisplayInfo: {
          processingMessage: `Listing ${bulkItems.length} asset(s) on OOX Marketplace...`,
          errorMessage: 'Failed to list assets on OOX.',
          successMessage: `Successfully listed ${bulkItems.length} asset(s) on OOX! 🎉`
        }
      });

      // Optimistic UI updates
      const listedMap = new Map(nftsToSell.map(i => [i.nft.identifier, parseInt(i.quantity, 10) || 1]));

      setItems(prev => {
        return prev.map(n => {
          const listedQty = listedMap.get(n.identifier);
          if (listedQty !== undefined) {
            const currentBalance = parseInt(n.balance || '1', 10);
            if (currentBalance > listedQty) {
              return { ...n, balance: (currentBalance - listedQty).toString() };
            }
            return null;
          }
          return n;
        }).filter((n): n is NormalizedNft => n !== null);
      });

      onSuccess?.();

    } catch (err: unknown) {
      console.error('Failed to sell multiple NFTs:', err);
      const message = err instanceof Error ? err.message : 'Check balances and try again.';
      alert(`Error: ${message}`);
    }
  };

  const handleSendMultipleNfts = async (
    nftsToSend: { nft: NormalizedNft; quantity: string }[],
    recipient: string,
    onSuccess?: () => void
  ) => {
    if (!walletAddress || nftsToSend.length === 0) return;

    try {
      const cleanRecipient = recipient.trim().replace(/^@/, '').replace(/\.elrond$/, '');
      let recipientAddr: Address;

      if (cleanRecipient.startsWith('erd1') && cleanRecipient.length === 62) {
        recipientAddr = new Address(cleanRecipient);
      } else {
        const response = await fetch(`${network.apiAddress}/usernames/${cleanRecipient}`);
        if (!response.ok) {
          throw new Error(`Herotag "${cleanRecipient}" not found on MultiversX.`);
        }
        const herotagData = await response.json();
        if (!herotagData.address) {
          throw new Error(`Could not resolve address for herotag "${cleanRecipient}".`);
        }
        recipientAddr = new Address(herotagData.address);
      }

      const factoryConfig = new TransactionsFactoryConfig({ chainID: network.chainId });
      const factory = new TransferTransactionsFactory({ config: factoryConfig });

      const tokenTransfers: TokenTransfer[] = [];

      for (const item of nftsToSend) {
        const lastDashIndex = item.nft.identifier.lastIndexOf('-');
        if (lastDashIndex === -1) continue;

        const collection = item.nft.identifier.substring(0, lastDashIndex);
        const nonce = parseInt(item.nft.identifier.substring(lastDashIndex + 1), 16);
        const qty = item.nft.type === 'NFT' ? 1 : (parseInt(item.quantity, 10) || 1);

        tokenTransfers.push(
          new TokenTransfer({
            token: new Token({ identifier: collection, nonce: BigInt(nonce) }),
            amount: BigInt(qty)
          })
        );
      }

      if (tokenTransfers.length === 0) return;

      const MAX_TRANSFERS_PER_TX = 25;
      const transactions: Transaction[] = [];

      for (let i = 0; i < tokenTransfers.length; i += MAX_TRANSFERS_PER_TX) {
        const chunk = tokenTransfers.slice(i, i + MAX_TRANSFERS_PER_TX);
        const tx = await factory.createTransactionForESDTTokenTransfer(
          new Address(walletAddress),
          {
            receiver: recipientAddr,
            tokenTransfers: chunk,
          }
        );

        // TransferTransactionsFactory underestimates gas for MultiESDTNFTTransfer on NFTs v2 / rich metadata.
        // Allocate 1.2M gas per NFT + 500k buffer + exact data movement cost (50k + 1500/byte).
        const safeGasLimit =
          50_000n +
          BigInt(tx.data.length) * 1_500n +
          BigInt(chunk.length) * 1_200_000n +
          500_000n;
        if (tx.gasLimit < safeGasLimit) {
          tx.gasLimit = safeGasLimit;
        }

        transactions.push(Transaction.newFromPlainObject(tx.toPlainObject()));
      }

      await signAndSendTransactions({
        transactions,
        transactionsDisplayInfo: {
          processingMessage: `Sending ${nftsToSend.length} asset(s) to ${cleanRecipient}...`,
          errorMessage: 'Failed to send batch Assets.',
          successMessage: `Successfully sent ${nftsToSend.length} asset(s) to ${cleanRecipient}! 🎉`
        }
      });

      const sentMap = new Map(nftsToSend.map(i => [i.nft.identifier, parseInt(i.quantity, 10) || 1]));

      setItems(prev => {
        return prev.map(n => {
          const sentQty = sentMap.get(n.identifier);
          if (sentQty !== undefined) {
            const currentBalance = parseInt(n.balance || '1', 10);
            if (currentBalance > sentQty) {
              return { ...n, balance: (currentBalance - sentQty).toString() };
            }
            return null;
          }
          return n;
        }).filter((n): n is NormalizedNft => n !== null);
      });

      onSuccess?.();

    } catch (err: unknown) {
      console.error('Failed to send multiple NFTs:', err);
      const message = err instanceof Error ? err.message : 'Check inputs and try again.';
      alert(`Error: ${message}`);
    }
  };

  const handleBurnMultipleNfts = async (
    nftsToBurn: { nft: NormalizedNft; quantity: string }[],
    onSuccess?: () => void
  ) => {
    if (!walletAddress || nftsToBurn.length === 0) return;

    try {
      const factoryConfig = new TransactionsFactoryConfig({ chainID: network.chainId });
      const tokenFactory = new TokenManagementTransactionsFactory({ config: factoryConfig });
      const transferFactory = new TransferTransactionsFactory({ config: factoryConfig });
      const burnAddress = Address.newFromBech32(MULTIVERSX_BURN_ADDRESS);

      // Check ESDTRoleNFTBurn once per unique collection
      const uniqueCollections = Array.from(
        new Set(
          nftsToBurn
            .map((item) => {
              const idx = item.nft.identifier.lastIndexOf('-');
              return idx === -1 ? '' : item.nft.identifier.substring(0, idx);
            })
            .filter(Boolean)
        )
      );
      const burnRoleMap = new Map<string, boolean>();
      await Promise.all(
        uniqueCollections.map(async (col) => {
          burnRoleMap.set(col, await checkHasNftBurnRole(network?.apiAddress, col, walletAddress));
        })
      );

      const transactions: Transaction[] = [];
      const deadTransfers: TokenTransfer[] = [];

      for (const item of nftsToBurn) {
        const lastDashIndex = item.nft.identifier.lastIndexOf('-');
        if (lastDashIndex === -1) continue;

        const collection = item.nft.identifier.substring(0, lastDashIndex);
        const nonce = parseInt(item.nft.identifier.substring(lastDashIndex + 1), 16);
        const burnQty = item.nft.type === 'NFT' ? 1 : (parseInt(item.quantity, 10) || 1);

        if (burnRoleMap.get(collection)) {
          const tx = await tokenFactory.createTransactionForBurningQuantity(
            new Address(walletAddress),
            {
              tokenIdentifier: collection,
              tokenNonce: BigInt(nonce),
              quantity: BigInt(burnQty),
            }
          );
          tx.gasLimit = 10_000_000n;
          transactions.push(Transaction.newFromPlainObject(tx.toPlainObject()));
        } else {
          deadTransfers.push(
            new TokenTransfer({
              token: new Token({ identifier: collection, nonce: BigInt(nonce) }),
              amount: BigInt(burnQty),
            })
          );
        }
      }

      // Batch dead-address burns in chunks of 25 with safe gas limit
      const MAX_TRANSFERS_PER_TX = 25;
      for (let i = 0; i < deadTransfers.length; i += MAX_TRANSFERS_PER_TX) {
        const chunk = deadTransfers.slice(i, i + MAX_TRANSFERS_PER_TX);
        const tx = await transferFactory.createTransactionForESDTTokenTransfer(
          new Address(walletAddress),
          {
            receiver: burnAddress,
            tokenTransfers: chunk,
          }
        );
        const safeGasLimit =
          50_000n +
          BigInt(tx.data.length) * 1_500n +
          BigInt(chunk.length) * 1_200_000n +
          500_000n;
        if (tx.gasLimit < safeGasLimit) {
          tx.gasLimit = safeGasLimit;
        }
        transactions.push(Transaction.newFromPlainObject(tx.toPlainObject()));
      }

      if (transactions.length === 0) return;

      await signAndSendTransactions({
        transactions,
        transactionsDisplayInfo: {
          processingMessage: `Burning ${nftsToBurn.length} asset(s)...`,
          errorMessage: 'Failed to burn batch Assets.',
          successMessage: `Successfully burned ${nftsToBurn.length} asset(s)! 🔥`
        }
      });

      const burnedMap = new Map(nftsToBurn.map(i => [i.nft.identifier, parseInt(i.quantity, 10) || 1]));

      setItems(prev => {
        return prev.map(n => {
          const burnedQty = burnedMap.get(n.identifier);
          if (burnedQty !== undefined) {
            const currentBalance = parseInt(n.balance || '1', 10);
            if (currentBalance > burnedQty) {
              return { ...n, balance: (currentBalance - burnedQty).toString() };
            }
            return null;
          }
          return n;
        }).filter((n): n is NormalizedNft => n !== null);
      });

      onSuccess?.();

    } catch (err: unknown) {
      console.error('Failed to burn multiple NFTs:', err);
      const message = err instanceof Error ? err.message : 'Check balances and permissions.';
      alert(`Error: ${message}`);
    }
  };

  const handleWithdrawListing = async (
    auctionId: number,
    assetName: string,
    onSuccess?: () => void
  ) => {
    if (!walletAddress) return;

    try {
      const oox = getOOXClient(network?.chainId, OOX_CONTRACT_ADDRESS);
      const tx = await oox.tx.cancel({
        sender: walletAddress,
        auctionId,
      });

      await signAndSendTransactions({
        transactions: [Transaction.newFromPlainObject(tx.toPlainObject())],
        transactionsDisplayInfo: {
          processingMessage: `Withdrawing ${assetName} from OOX Marketplace...`,
          errorMessage: 'Failed to withdraw listing.',
          successMessage: `${assetName} withdrawn from OOX Marketplace!`,
        },
      });

      onSuccess?.();
    } catch (err: unknown) {
      console.error('Failed to withdraw listing:', err);
      const message = err instanceof Error ? err.message : 'Unable to withdraw listing.';
      alert(`Error: ${message}`);
    }
  };

  const handleChangeListingPrice = async (
    params: {
      auctionId: number;
      assetName: string;
      isAuction: boolean;
      newPrice: string;
      newBuyNowPrice?: string;
      paymentToken: string;
    },
    onSuccess?: (updated: {
      minBid: string;
      maxBid: string | null;
      price: string;
      paymentToken: string;
      paymentTokenDecimals: number;
    }) => void
  ) => {
    if (!walletAddress) return;

    try {
      const tokenConfig = OOX_PAYMENT_TOKENS.find((t) => t.identifier === params.paymentToken);
      const decimals = tokenConfig?.decimals ?? 18;
      const ticker = tokenConfig?.ticker ?? params.paymentToken.split('-')[0];

      const minBidAtomic = parseAmount(normalizePriceInput(params.newPrice), decimals);
      if (minBidAtomic <= 0n) {
        throw new Error(params.isAuction ? 'Starting bid must be greater than 0.' : 'New price must be greater than 0.');
      }

      let maxBidAtomic = minBidAtomic;
      if (params.isAuction) {
        const cleanBuyNow = params.newBuyNowPrice ? normalizePriceInput(params.newBuyNowPrice) : '';
        if (cleanBuyNow) {
          maxBidAtomic = parseAmount(cleanBuyNow, decimals);
          if (maxBidAtomic <= minBidAtomic) {
            throw new Error('Buy Now price must be strictly higher than the starting bid.');
          }
        } else {
          maxBidAtomic = 0n;
        }
      }

      const oox = getOOXClient(network?.chainId, OOX_CONTRACT_ADDRESS);
      const tx = await oox.tx.changePrice({
        sender: walletAddress,
        auctionIds: [params.auctionId],
        minBid: minBidAtomic,
        maxBid: maxBidAtomic,
        paymentToken: params.paymentToken,
      });

      await signAndSendTransactions({
        transactions: [Transaction.newFromPlainObject(tx.toPlainObject())],
        transactionsDisplayInfo: {
          processingMessage: `Updating price of ${params.assetName} to ${params.newPrice} ${ticker}...`,
          errorMessage: 'Failed to update listing price.',
          successMessage: `Price updated for ${params.assetName}!`,
        },
      });

      onSuccess?.({
        minBid: minBidAtomic.toString(),
        maxBid: maxBidAtomic > 0n ? maxBidAtomic.toString() : null,
        price: (maxBidAtomic > 0n ? maxBidAtomic : minBidAtomic).toString(),
        paymentToken: params.paymentToken,
        paymentTokenDecimals: decimals,
      });
    } catch (err: unknown) {
      console.error('Failed to change listing price:', err);
      const message = err instanceof Error ? err.message : 'Unable to update listing price.';
      alert(`Error: ${message}`);
    }
  };

  return {
    handleSendNft,
    handleBurnNft,
    handleSellNft,
    handleSellMultipleNfts,
    handleSendMultipleNfts,
    handleBurnMultipleNfts,
    handleWithdrawListing,
    handleChangeListingPrice,
  };
}
