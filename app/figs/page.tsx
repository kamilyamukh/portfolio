// Preview of one figure for filming with stageshow's film.mjs: /figs?name=<demo>. Development only.
import { notFound } from "next/navigation";
import Dss from "@/demos/dss";
import Recount from "@/demos/recount";
import Naming from "@/demos/naming";
import Opera from "@/demos/opera";
import Singing from "@/demos/singing";
import Switching from "@/demos/switching";

const FIGS = { dss: Dss, recount: Recount, naming: Naming, opera: Opera, singing: Singing, switching: Switching } as const;

export default async function Figs({ searchParams }: { searchParams: Promise<{ name?: string }> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const { name = "" } = await searchParams;
  const Fig = FIGS[name as keyof typeof FIGS];
  if (!Fig) notFound();
  return (
    <main className="mx-auto w-full max-w-[632px] px-4 pt-12">
      <div id="example">
        <Fig />
      </div>
    </main>
  );
}
