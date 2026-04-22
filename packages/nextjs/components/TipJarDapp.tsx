"use client";

import { useMemo, useState } from "react";
import { formatEther, isAddress, parseEther } from "viem";
import { useAccount, useReadContract, useWaitForTransactionReceipt, useWriteContract } from "wagmi";
import { useDeployedContractInfo } from "~~/hooks/scaffold-eth";

export default function TipJarDapp() {
  const [tipAmount, setTipAmount] = useState("0.001");
  const [searchAddress, setSearchAddress] = useState("");

  const { address } = useAccount();
  const { data: deployedContractData } = useDeployedContractInfo("TipJar");

  const contractAddress = deployedContractData?.address;
  const contractAbi = deployedContractData?.abi;

  const validSearchAddress = useMemo(() => {
    return isAddress(searchAddress) ? searchAddress : undefined;
  }, [searchAddress]);

  const formatEthValue = (value: unknown) => {
    return typeof value === "bigint" ? `${formatEther(value)} ETH` : "0 ETH";
  };

  const { data: owner, refetch: refetchOwner } = useReadContract({
    address: contractAddress,
    abi: contractAbi,
    functionName: "owner",
    query: { enabled: !!contractAddress && !!contractAbi },
  });

  const { data: balance, refetch: refetchBalance } = useReadContract({
    address: contractAddress,
    abi: contractAbi,
    functionName: "getBalance",
    query: { enabled: !!contractAddress && !!contractAbi },
  });

  const { data: myTips, refetch: refetchMyTips } = useReadContract({
    address: contractAddress,
    abi: contractAbi,
    functionName: "getTipAmount",
    args: address ? [address] : undefined,
    query: { enabled: !!contractAddress && !!contractAbi && !!address },
  });

  const { data: searchedTips, refetch: refetchSearchedTips } = useReadContract({
    address: contractAddress,
    abi: contractAbi,
    functionName: "getTipAmount",
    args: validSearchAddress ? [validSearchAddress] : undefined,
    query: { enabled: !!contractAddress && !!contractAbi && !!validSearchAddress },
  });

  const { writeContract, data: hash, isPending, error } = useWriteContract();

  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
  });

  const isOwner = !!address && !!owner && typeof owner === "string" && address.toLowerCase() === owner.toLowerCase();

  const refreshAll = async () => {
    await Promise.all([
      refetchOwner(),
      refetchBalance(),
      refetchMyTips(),
      validSearchAddress ? refetchSearchedTips() : Promise.resolve(),
    ]);
  };

  const handleTip = () => {
    if (!tipAmount || Number(tipAmount) <= 0) {
      alert("팁 금액을 0보다 크게 입력하세요.");
      return;
    }

    if (!contractAddress || !contractAbi) {
      alert("컨트랙트 정보를 아직 불러오지 못했습니다.");
      return;
    }

    writeContract({
      address: contractAddress,
      abi: contractAbi,
      functionName: "tip",
      value: parseEther(tipAmount),
    });
  };

  const handleWithdraw = () => {
    if (!contractAddress || !contractAbi) {
      alert("컨트랙트 정보를 아직 불러오지 못했습니다.");
      return;
    }

    writeContract({
      address: contractAddress,
      abi: contractAbi,
      functionName: "withdrawTips",
    });
  };

  return (
    <main className="min-h-screen bg-base-200 p-8">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="rounded-2xl bg-base-100 p-6 shadow">
          <h1 className="text-3xl font-bold">TipJar DApp</h1>
          <p className="mt-2 text-sm break-all">컨트랙트 주소: {contractAddress ?? "불러오는 중..."}</p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl bg-base-100 p-6 shadow">
            <h2 className="font-bold">Owner</h2>
            <p className="mt-2 break-all text-sm">{typeof owner === "string" ? owner : "..."}</p>
          </div>

          <div className="rounded-2xl bg-base-100 p-6 shadow">
            <h2 className="font-bold">컨트랙트 잔액</h2>
            <p className="mt-2 text-xl">{formatEthValue(balance)}</p>
          </div>

          <div className="rounded-2xl bg-base-100 p-6 shadow">
            <h2 className="font-bold">내 누적 팁 금액</h2>
            <p className="mt-2 text-xl">{formatEthValue(myTips)}</p>
          </div>
        </div>

        <div className="rounded-2xl bg-base-100 p-6 shadow">
          <h2 className="mb-4 text-xl font-bold">팁 보내기</h2>

          <div className="flex gap-3">
            <input
              className="input input-bordered flex-1"
              value={tipAmount}
              onChange={e => setTipAmount(e.target.value)}
              placeholder="0.001"
            />
            <button
              className="btn btn-primary"
              disabled={!contractAddress || !contractAbi || isPending || isConfirming}
              onClick={handleTip}
            >
              팁 보내기
            </button>
          </div>

          {error && <p className="mt-3 break-all text-sm text-red-500">{error.message}</p>}

          {isPending && <p className="mt-3 text-sm">지갑 승인 대기 중...</p>}
          {isConfirming && <p className="mt-3 text-sm">트랜잭션 처리 중...</p>}

          {isSuccess && (
            <div className="mt-3">
              <p className="text-sm text-green-600">트랜잭션 완료</p>
              <button className="btn btn-success btn-sm mt-2" onClick={refreshAll}>
                새로고침
              </button>
            </div>
          )}
        </div>

        <div className="rounded-2xl bg-base-100 p-6 shadow">
          <h2 className="mb-4 text-xl font-bold">특정 주소 조회</h2>

          <div className="flex gap-3">
            <input
              className="input input-bordered flex-1"
              value={searchAddress}
              onChange={e => setSearchAddress(e.target.value)}
              placeholder="0x..."
            />
            <button className="btn btn-neutral" disabled={!validSearchAddress} onClick={() => refetchSearchedTips()}>
              조회
            </button>
          </div>

          {searchAddress && !validSearchAddress && (
            <p className="mt-3 text-sm text-red-500">올바른 주소 형식이 아닙니다.</p>
          )}

          {validSearchAddress && (
            <p className="mt-4 break-all text-sm">
              {validSearchAddress} → {formatEthValue(searchedTips)}
            </p>
          )}
        </div>

        {isOwner && (
          <div className="rounded-2xl bg-base-100 p-6 shadow">
            <h2 className="mb-4 text-xl font-bold">Owner 기능</h2>
            <button
              className="btn btn-error"
              disabled={!contractAddress || !contractAbi || isPending || isConfirming}
              onClick={handleWithdraw}
            >
              팁 인출하기
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
