"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { btnOutline, btnPrimary, container } from "@/components/ui/classes";
import { ErrorState, Loading } from "@/components/ui/States";
import { api, ApiError } from "@/lib/api";
import { cancelOrder as cancelCartOrder } from "@/lib/cart-hold";
import { vnd } from "@/lib/format";
import { useApi, useRequireAuth } from "@/lib/hooks";
import type { Order } from "@/lib/types";
import { useAuthStore } from "@/store/auth";

export default function OrderFailedView({ id }: { id: number }) {
  const router = useRouter();
  const ready = useRequireAuth();
  const setUser = useAuthStore((s) => s.setUser);

  const { data: order, error, loading, reload } = useApi<Order | null>(
    () => (ready ? api.orders.get(id) : Promise.resolve(null)),
    [id, ready],
  );

  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  // Đơn đã thanh toán / đã xử lý thì không còn là màn hình "thất bại".
  useEffect(() => {
    if (!order) return;
    if (order.status === "PAID") router.replace(`/orders/success?id=${order.id}`);
    else if (order.status !== "PENDING" && order.status !== "PAYMENT_FAILED")
      router.replace(`/orders/detail?id=${order.id}`);
  }, [order, router]);

  if (!ready || (loading && !order)) return <Loading />;
  if (error && !order) {
    return (
      <div className={`${container} py-6 sm:py-10`}>
        <ErrorState error={error} onRetry={reload} />
      </div>
    );
  }
  if (!order || (order.status !== "PENDING" && order.status !== "PAYMENT_FAILED")) {
    return <Loading />;
  }

  const reason =
    order.payment?.failureReason ?? "Giao dịch chưa hoàn tất. Bạn chưa bị trừ tiền.";

  // "Thử lại" là <Link href="/checkout">: khách quay về trang thanh toán, chọn lại Ví / Thẻ
  // rồi bấm thanh toán (Idempotency-Key mới được sinh ở CheckoutView), đúng sơ đồ Activity-01b.

  async function cancelOrder() {
    if (!order || busy) return;
    if (!window.confirm(`Hủy đơn ${order.code}? Giỏ hàng của bạn vẫn được giữ.`)) return;
    setBusy(true);
    setActionError(null);
    try {
      await cancelCartOrder(order.id);
      api.auth.me().then(setUser).catch(() => {});
      router.replace("/cart");
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Đã có lỗi xảy ra");
      setBusy(false);
    }
  }

  return (
    <div className={`${container} flex justify-center py-6 sm:py-12`}>
      <div className="w-full max-w-[560px] rounded-2xl border border-line bg-white p-5 text-center sm:p-8">
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-[#FBE7E7] text-danger">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </div>
        <h1 className="text-2xl font-bold text-ink sm:text-[28px]">Thanh toán chưa thành công</h1>
        <p className="mt-2 text-sm text-muted">{reason}</p>

        <dl className="mt-6 divide-y divide-line rounded-xl bg-cream/60 px-4 text-left text-sm sm:px-5">
          <div className="flex items-center justify-between py-3">
            <dt className="text-muted">Mã đơn</dt>
            <dd className="font-bold text-ink">{order.code}</dd>
          </div>
          <div className="flex items-center justify-between py-3">
            <dt className="text-muted">Số tiền</dt>
            <dd className="font-bold text-brand">{vnd(order.total)}</dd>
          </div>
        </dl>
        <p className="mt-3 text-xs text-muted">
          Giỏ hàng của bạn vẫn được giữ nguyên và chưa bị trừ tiền.
        </p>

        {actionError && (
          <div role="alert" className="mt-4 rounded-lg bg-[#FBE7E7] px-4 py-3 text-sm text-danger">
            {actionError}
          </div>
        )}

        <div className="mt-6 flex flex-col gap-3">
          <Link href="/checkout" className={`${btnPrimary} w-full py-4`}>
            Thử lại · chọn lại phương thức thanh toán
          </Link>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link href="/cart" className={`${btnOutline} flex-1`}>
              Quay lại giỏ hàng
            </Link>
            <button onClick={cancelOrder} disabled={busy} className={`${btnOutline} flex-1`}>
              Hủy đơn này
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
