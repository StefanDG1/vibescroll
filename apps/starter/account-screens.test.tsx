import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";

const mock = vi.hoisted(() => ({
  local: vi.fn(),
  query: vi.fn(),
  productPage: vi.fn(),
}));
vi.mock("@/lib/backend", () => ({
  backend: async () => ({ query: mock.query }),
  api: {
    organizations: {
      details: "workspace",
      members: "members",
      invitations: "invitations",
      auditLogPage: "audit",
    },
    onboarding: { status: "onboarding" },
    billing: { authorize: "billing" },
    commerce: { catalogue: "catalogue" },
    product: { usage: "usage" },
    billingChanges: { quote: "quote" },
    invoiceOperations: { status: "invoice-access", queue: "invoice-queue" },
  },
}));
vi.mock("@/lib/local-snapshot-request", () => ({
  localSnapshotRequest: mock.local,
}));
vi.mock("@/app/actions", () => ({
  inviteMember: vi.fn(),
  changeMember: vi.fn(),
  revokeInvite: vi.fn(),
  startV1Checkout: vi.fn(),
  cancelV1Subscription: vi.fn(),
  buyV1Credits: vi.fn(),
  requestV1Refund: vi.fn(),
  billingPortal: vi.fn(),
  refreshBilling: vi.fn(),
  applyV1Change: vi.fn(),
  recordInvoiceReceipt: vi.fn(),
}));
vi.mock("@/components/private-library-upgrade", () => ({
  PrivateLibraryUpgrade: () => null,
}));
vi.mock("@/components/product-page", () => ({ ProductPage: mock.productPage }));
vi.mock("@/components/refresh-account-section", () => ({
  RefreshAccountSection: ({ label }: { label: string }) => (
    <button type="button">{label}</button>
  ),
}));

import TeamPage from "./app/app/[org]/team/page";
import BillingPage from "./app/app/[org]/billing/page";
import QuotePage from "./app/app/[org]/billing/change/[id]/page";
import InvoicesPage from "./app/account/invoices/page";
import AuditPage from "./app/app/[org]/audit/page";
import PrivacyPage from "./app/app/[org]/privacy/page";
import { AccountConnections } from "./components/account-connections";
import { AccountPrivacy } from "./components/account-privacy";
import { proOffer } from "../../packages/billing/pro-offer";

const organizationId = "crew";
const params = Promise.resolve({ org: organizationId });

afterEach(() => vi.resetAllMocks());

it("matches GitHub controls to role boundaries and omits removed legacy BYOK, Telegram, LaunchProof, and local-computer panels", () => {
  const renderConnections = (role: string, githubConnected: boolean) =>
    renderToStaticMarkup(
      <AccountConnections
        organizationId={organizationId}
        githubConnected={githubConnected}
        canLoad
        readOnly={role === "viewer"}
        role={role}
        demo={false}
        busy={false}
        call={vi.fn()}
        openProjects={vi.fn()}
      />,
    );

  const admin = renderConnections("admin", false);
  expect(admin).toContain(
    `/api/github/connect?organizationId=${organizationId}`,
  );
  expect(admin).not.toContain('name="secret"');
  expect(admin).not.toContain("Telegram");
  expect(admin).not.toContain("LaunchProof");
  expect(admin).not.toContain("Computers");
  expect(renderConnections("admin", true)).not.toContain("Disconnect GitHub");
  expect(renderConnections("member", false)).not.toContain("Link GitHub");

  const owner = renderConnections("owner", true);
  expect(owner).toContain("Disconnect GitHub");
  expect(owner).not.toContain('name="secret"');
  expect(owner).not.toContain("OpenAI API credential");
});

it("shows a Team access state without requesting member records as a viewer", async () => {
  mock.query.mockResolvedValue({
    name: "Crew",
    role: "viewer",
    private: false,
  });
  const html = renderToStaticMarkup(await TeamPage({ params }));
  expect(html).toContain("Ask a workspace owner or admin");
  expect(html).not.toContain("Create invitation");
  expect(mock.query).toHaveBeenCalledExactlyOnceWith("workspace", {
    organizationId,
  });
});

it("keeps member invitations available to admins while role changes stay with owners", async () => {
  mock.query.mockImplementation(async (operation) => {
    if (operation === "workspace")
      return { name: "Crew", role: "admin", private: false };
    if (operation === "members")
      return [
        {
          id: "member",
          name: "A member",
          email: "member@example.test",
          role: "member",
        },
      ];
    return [];
  });
  const html = renderToStaticMarkup(await TeamPage({ params }));
  expect(html).toContain("member@example.test");
  expect(html).toContain("Create invitation");
  expect(html).not.toContain("Save role");
});

it("keeps an admin invitation protected and shows expiry on the affected row", async () => {
  mock.query.mockImplementation(async (operation) => {
    if (operation === "workspace")
      return { name: "Crew", role: "admin", private: false };
    if (operation === "members") return [];
    return [
      {
        id: "expired",
        email: "past@example.test",
        role: "member",
        expiresAt: 1,
      },
      {
        id: "protected",
        email: "admin@example.test",
        role: "admin",
        expiresAt: Date.now() + 120_000,
      },
    ];
  });
  const html = renderToStaticMarkup(await TeamPage({ params }));
  expect(html).toContain("Clear expired invitation");
  expect(html).toContain("admin@example.test");
  expect(html).not.toContain('value="protected"');
});

it("keeps resolved audit activity visible with an exact older-page cursor", async () => {
  const at = Date.UTC(2026, 10, 4);
  mock.query.mockImplementation(async (operation) => {
    if (operation === "workspace")
      return { name: "Crew", role: "owner", private: false };
    return {
      page: [
        {
          _id: "audit-row",
          action: "membership.member",
          actorName: "Crew owner",
          target: "related-record",
          at,
        },
      ],
      isDone: false,
      continueCursor: "older+1",
    };
  });
  const html = renderToStaticMarkup(await AuditPage({ params }));
  expect(html).toContain("Granted member access");
  expect(html).toContain("Crew owner");
  expect(html).toContain("Affected record");
  expect(html).toContain("cursor=older%2B1");
});

it("groups privacy actions and only exposes workspace export to owners without manual sharing clutter", () => {
  const render = (role: string) =>
    renderToStaticMarkup(
      <AccountPrivacy
        org={organizationId}
        role={role}
        preview={false}
        demo={false}
      />,
    );
  const owner = render("owner");
  expect(owner).toContain("Download content export");
  expect(owner).toContain("Manage account data");
  expect(owner).not.toContain("Review shared posts");
  expect(render("viewer")).not.toContain("Download content export");
});

it("keeps the privacy frame and a retry when its workspace read is unavailable", async () => {
  mock.productPage.mockRejectedValueOnce(new Error("Preview timeout"));
  const html = renderToStaticMarkup(await PrivacyPage({ params }));
  expect(html).toContain("Privacy settings unavailable");
  expect(html).toContain("Refresh privacy settings");
  expect(html).not.toContain("Download content export");
});

it("shows the catalogue without opening billing reads or submit actions in the snapshot", async () => {
  mock.local.mockResolvedValue(true);
  mock.query.mockResolvedValue({ legacy: true });
  const html = renderToStaticMarkup(await BillingPage({ params }));
  expect(html).toContain("Allowance and subscription details are unavailable.");
  expect(html).toContain("Compare renewal options");
  expect(html).not.toContain("Continue to checkout");
  expect(mock.query).toHaveBeenCalledExactlyOnceWith("workspace", {
    organizationId,
  });
});

it("presents a bound plan quote with its amount and acknowledgement", async () => {
  mock.query.mockResolvedValue({
    organizationId,
    tier: "pro",
    interval: "monthly",
    state: "quoted",
    amount: 3175,
    prorationDate: 1794831200,
    periodEnd: 1797509600,
    expiresAt: Date.now() + 120_000,
  });
  const html = renderToStaticMarkup(
    await QuotePage({
      params: Promise.resolve({ org: organizationId, id: "quote-id" }),
    }),
  );
  expect(html).toContain("EUR 31.75");
  expect(html).toContain("Quote expiration");
  expect(html).toContain("Approve this total and upgrade");
  expect(html).toContain('name="quoteId"');
  expect(html).toContain('value="quote-id"');
});

it("suppresses approval of an expired plan quote", async () => {
  mock.query.mockResolvedValue({
    organizationId,
    tier: "pro",
    interval: "monthly",
    state: "quoted",
    amount: 3175,
    prorationDate: 1794831200,
    periodEnd: 1797509600,
    expiresAt: 1,
  });
  const html = renderToStaticMarkup(
    await QuotePage({
      params: Promise.resolve({ org: organizationId, id: "expired-quote" }),
    }),
  );
  expect(html).toContain("This quote expired");
  expect(html).not.toContain("Approve this total and upgrade");
});

it("shows a zero verified allowance and routes a payment problem to existing billing", async () => {
  mock.query.mockImplementation(async (operation) => {
    if (operation === "workspace")
      return { name: "Crew", role: "owner", private: true };
    if (operation === "onboarding") return { legacy: true };
    if (operation === "billing")
      return {
        personal: true,
        billing: {
          subscriptionId: "sub_fixture",
          status: "past_due",
          periodEnd: Date.now() + 120_000,
        },
      };
    if (operation === "catalogue")
      return { proOffer: { ...proOffer, configured: true }, liveEnabled: true };
    return { wallet: { tier: "pro", periodEnd: 0 }, pools: [], entries: [] };
  });
  const html = renderToStaticMarkup(await BillingPage({ params }));
  expect(html).toContain("Payment needs attention");
  expect(html).toContain("Payment details and invoices");
  expect(html).toContain("<dd>0</dd>");
  expect(html).not.toContain("Continue to checkout");
  expect(html).not.toContain("Buy processing credits");
});

it("shows the recorded invoice reference and keeps pending submission actions separate", async () => {
  const dueAt = 1794831200000;
  mock.query.mockImplementation(async (operation) => {
    if (operation === "invoice-access") return { allowed: true };
    return {
      mode: "test",
      observedAt: dueAt + 1000,
      isDone: true,
      page: [
        {
          _id: "sent",
          invoiceId: "in_sent",
          organizationId,
          dueAt,
          state: "submitted",
          receipt: "reference-123",
        },
        {
          _id: "open",
          invoiceId: "in_open",
          organizationId,
          dueAt,
          state: "pending",
        },
      ],
    };
  });
  const html = renderToStaticMarkup(
    await InvoicesPage({ searchParams: Promise.resolve({}) }),
  );
  expect(html).toContain("reference-123");
  expect(html).toContain("Overdue");
  expect(html.match(/Record submission reference/g)).toHaveLength(1);
});
