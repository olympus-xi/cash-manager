import Link from 'next/link';

export default function OfflinePage() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-slate-50 px-6">
      <div className="max-w-sm text-center">
        <p className="text-4xl">📴</p>
        <h1 className="mt-3 text-lg font-bold text-slate-900">ไม่มีการเชื่อมต่อ</h1>
        <p className="mt-2 text-sm text-slate-500">
          การบันทึกรายการต้องใช้อินเทอร์เน็ต กลับมาเชื่อมต่อแล้วลองอีกครั้ง
        </p>
        <Link
          href="/"
          className="mt-5 inline-block rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-white"
        >
          ลองอีกครั้ง
        </Link>
      </div>
    </main>
  );
}
