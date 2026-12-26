import { Lock, Server, ShieldAlert } from 'lucide-react';

export function PrivacyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div>
        <span className="inline-block rounded-full bg-[#DCFCE7] px-3 py-1 text-xs font-bold text-[#15803D]">
          Privacy &amp; Security Architecture
        </span>
        <h1 className="mt-3 text-3xl font-extrabold text-[#1C1C28]">
          How NutriLens Handles Data &amp; OAuth Sessions
        </h1>
      </div>

      <div className="space-y-4">
        <div className="rounded-2xl border border-[#E5E0D8] bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2 font-bold text-[#1C1C28]">
            <Lock className="h-5 w-5 text-[#F26B1D]" />
            Server-Side OAuth 2.1 + PKCE
          </div>
          <p className="mt-2 text-sm text-[#475569] leading-relaxed">
            Swiggy Food MCP authentication uses OAuth 2.1 with PKCE (<code>S256</code>) and
            state CSRF verification executed strictly on the Express backend. Access tokens,
            refresh tokens, and PKCE verifiers are never placed in browser storage or
            exposed to client JavaScript.
          </p>
        </div>

        <div className="rounded-2xl border border-[#E5E0D8] bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2 font-bold text-[#1C1C28]">
            <Server className="h-5 w-5 text-[#15803D]" />
            Local JSON Persistence (Prototype Storage)
          </div>
          <p className="mt-2 text-sm text-[#475569] leading-relaxed">
            This local prototype stores restaurants, dishes, recipes, Boost add-ons, and the
            shopping cart in a local JSON file behind a repository storage abstraction
            (<code>IDataStore</code>) so it can be migrated to PostgreSQL or MongoDB later.
          </p>
        </div>

        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6">
          <div className="flex items-center gap-2 font-bold text-amber-900">
            <ShieldAlert className="h-5 w-5 text-amber-700" />
            Prototype Limitation Notice
          </div>
          <p className="mt-2 text-sm text-amber-900 leading-relaxed">
            Local JSON persistence and unauthenticated owner-portal switching are designed for
            single-user local prototyping and demonstration. They are not production-grade
            multi-tenant authentication or authorization controls. Real food order placement
            and payment tools are explicitly blocked in this prototype.
          </p>
        </div>
      </div>
    </div>
  );
}
