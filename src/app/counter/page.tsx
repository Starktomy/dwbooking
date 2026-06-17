import Link from "next/link";

export default function CounterHome() {
  return (
    <div className="p-6 space-y-2">
      <h2 className="text-xl font-semibold">柜台</h2>
      <ul className="list-inside list-disc text-sm text-blue-600">
        <li><Link className="hover:underline" href="/counter/blocked-dates">设置不可预约日</Link></li>
        <li className="text-gray-400">查看所有预约 (Step 7)</li>
      </ul>
    </div>
  );
}
