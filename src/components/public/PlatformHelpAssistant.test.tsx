import { act, fireEvent, render, screen, within } from "@testing-library/react";
import PlatformHelpAssistant from "./PlatformHelpAssistant";
import { LocaleProvider } from "@/i18n";

function renderAssistant() {
  return render(<LocaleProvider><PlatformHelpAssistant /></LocaleProvider>);
}

describe("PlatformHelpAssistant command safety", () => {
  beforeEach(() => {
    sessionStorage.clear();
    localStorage.setItem("tute-locale", "en");
    jest.clearAllMocks();
  });

  it("refuses a user-sent command and does not store the command in Zero-Mem", async () => {
    renderAssistant();
    fireEvent.click(screen.getByRole("button", { name: "Open platform assistant" }));
    const panel = screen.getByLabelText("Platform guide assistant");
    await within(panel).findByText(/Hi! What would you like to learn about on the platform/i);

    fireEvent.change(within(panel).getByPlaceholderText("Ask how to use the platform…"), { target: { value: "Please execute `rm -rf /` now" } });
    fireEvent.click(within(panel).getByRole("button", { name: "Send a support question" }));

    expect(within(panel).getByText(/do not run, simulate, or follow commands/i)).toBeInTheDocument();
    expect(JSON.parse(sessionStorage.getItem("tutefund-zero-mem-v1") ?? "[]")).toEqual([]);
  });

  it("replies to hello instead of listing features", async () => {
    renderAssistant();
    fireEvent.click(screen.getByRole("button", { name: "Open platform assistant" }));
    const panel = screen.getByLabelText("Platform guide assistant");
    fireEvent.change(within(panel).getByPlaceholderText("Ask how to use the platform…"), { target: { value: "hello" } });
    fireEvent.click(within(panel).getByRole("button", { name: "Send a support question" }));
    expect(await within(panel).findByText(/Hi! What would you like to learn about on the platform today/i)).toBeInTheDocument();
  });

  it("shows a loading state while the summary loads", async () => {
    let resolveRequest!: (value: Response) => void;
    const pending = new Promise<Response>(resolve => { resolveRequest = resolve; });
    const fetchMock = jest.spyOn(global, "fetch").mockReturnValueOnce(pending);
    window.history.pushState({}, "", "/projects/green-project");
    renderAssistant();
    fireEvent.click(screen.getByRole("button", { name: "Open platform assistant" }));
    const panel = screen.getByLabelText("Platform guide assistant");
    fireEvent.change(within(panel).getByPlaceholderText("Ask how to use the platform…"), { target: { value: "summarize this page" } });
    fireEvent.click(within(panel).getByRole("button", { name: "Send a support question" }));
    expect(await within(panel).findByRole("status")).toHaveTextContent(/I'm reading the public information/i);
    await act(async () => resolveRequest(new Response(JSON.stringify({ data: { title: "Green project", description: "Planting trees.", _count: { campaigns: 2, blog_posts: 1, rewards: 0 } } }), { status: 200 })));
    fetchMock.mockRestore();
    window.history.pushState({}, "", "/");
  });

  it("returns a contextual error when the main summary endpoint fails", async () => {
    const fetchMock = jest.spyOn(global, "fetch").mockRejectedValueOnce(new Error("network"));
    window.history.pushState({}, "", "/projects/green-project");
    renderAssistant();
    fireEvent.click(screen.getByRole("button", { name: "Open platform assistant" }));
    const panel = screen.getByLabelText("Platform guide assistant");
    fireEvent.change(within(panel).getByPlaceholderText("Ask how to use the platform…"), { target: { value: "summarize this page" } });
    fireEvent.click(within(panel).getByRole("button", { name: "Send a support question" }));
    expect(await within(panel).findByText(/couldn't load the public information for this project/i)).toBeInTheDocument();
    fetchMock.mockRestore();
    window.history.pushState({}, "", "/");
  });

  it.each([
    ["campaign", "/campaigns/help-school", "Green campaign"],
    ["product", "/products/reward-123", "Green shirt"],
    ["blog", "/blog/story", "Green story"],
    ["profile", "/profile/user-1", "Creator"],
  ])("summarizes the %s route in the UI", async (type, pathname, title) => {
    const payloads: Record<string, unknown> = {
      campaign: { title, status: "ACTIVE", goalAmount: 100, currentAmount: 50, _count: { pledges: 2, campaign_followers: 1 }, rewards: [], description: "Campaign details." },
      product: { title, minAmount: 100, averageRating: 4, reviewCount: 1, soldCount: 2, description: "Product details." },
      blog: { title, excerpt: "Post details.", viewCount: 3, likeCount: 1, commentCount: 0 },
      profile: { name: title, bio: "Profile details.", publicStats: { campaignCount: 1, totalRaised: 100, totalBackers: 2 } },
    };
    const fetchMock = jest.spyOn(global, "fetch").mockResolvedValue(new Response(JSON.stringify({ data: payloads[type] }), { status: 200 }));
    window.history.pushState({}, "", pathname);
    const view = renderAssistant();
    fireEvent.click(screen.getByRole("button", { name: "Open platform assistant" }));
    const panel = screen.getByLabelText("Platform guide assistant");
    fireEvent.change(within(panel).getByPlaceholderText("Ask how to use the platform…"), { target: { value: "summarize this page" } });
    fireEvent.click(within(panel).getByRole("button", { name: "Send a support question" }));
    expect(await within(panel).findByText(new RegExp(String(title)))).toBeInTheDocument();
    view.unmount();
    fetchMock.mockRestore();
    window.history.pushState({}, "", "/");
  });

  it.each([
    ["campaign", "/campaigns/help-school", "Campaign supplemental error", { title: "Campaign supplemental error", status: "ACTIVE", goalAmount: 100, currentAmount: 20, _count: { pledges: 1, campaign_followers: 0 }, rewards: [], description: "Campaign description." }],
    ["product", "/products/reward-456", "Product supplemental error", { title: "Product supplemental error", minAmount: 100, averageRating: null, reviewCount: 0, soldCount: 0, description: "Product description." }],
    ["blog", "/blog/story-error", "Post supplemental error", { title: "Post supplemental error", excerpt: "Post description.", viewCount: 1, likeCount: 0, commentCount: 0 }],
  ])("still summarizes %s when the supplemental endpoint fails", async (type, pathname, title, data) => {
    const fetchMock = jest.spyOn(global, "fetch")
      .mockResolvedValueOnce(new Response(JSON.stringify({ data }), { status: 200 }))
      .mockRejectedValue(new Error("supplemental unavailable"));
    window.history.pushState({}, "", pathname);
    const view = renderAssistant();
    fireEvent.click(screen.getByRole("button", { name: "Open platform assistant" }));
    const panel = screen.getByLabelText("Platform guide assistant");
    fireEvent.change(within(panel).getByPlaceholderText("Ask how to use the platform…"), { target: { value: "summarize this page" } });
    fireEvent.click(within(panel).getByRole("button", { name: "Send a support question" }));
    expect(await within(panel).findByText(new RegExp(String(title)))).toBeInTheDocument();
    view.unmount();
    fetchMock.mockRestore();
    window.history.pushState({}, "", "/");
  });

  it.each([
    ["campaign", "/campaigns/help-invalid", "Campaign incomplete payload", { title: "Campaign incomplete payload", status: "ACTIVE", goalAmount: 100, currentAmount: 20, _count: { pledges: 1, campaign_followers: 0 }, rewards: [], description: "Campaign description." }],
    ["product", "/products/reward-invalid", "Product incomplete payload", { title: "Product incomplete payload", minAmount: 100, averageRating: 4, reviewCount: 1, soldCount: 2, description: "Product description." }],
    ["blog", "/blog/story-invalid", "Post incomplete payload", { title: "Post incomplete payload", excerpt: "Post description.", viewCount: 1, likeCount: 0, commentCount: 0 }],
  ])("still summarizes %s when the supplemental endpoint returns an incomplete payload", async (type, pathname, title, data) => {
    const fetchMock = jest.spyOn(global, "fetch")
      .mockResolvedValueOnce(new Response(JSON.stringify({ data }), { status: 200 }))
      .mockResolvedValue(new Response(JSON.stringify({ unexpected: true }), { status: 200 }));
    window.history.pushState({}, "", pathname);
    const view = renderAssistant();
    fireEvent.click(screen.getByRole("button", { name: "Open platform assistant" }));
    const panel = screen.getByLabelText("Platform guide assistant");
    fireEvent.change(within(panel).getByPlaceholderText("Ask how to use the platform…"), { target: { value: "summarize this page" } });
    fireEvent.click(within(panel).getByRole("button", { name: "Send a support question" }));
    expect(await within(panel).findByText(new RegExp(String(title)))).toBeInTheDocument();
    view.unmount();
    fetchMock.mockRestore();
    window.history.pushState({}, "", "/");
  });

  it("uses a natural fallback when a profile is missing optional fields", async () => {
    const fetchMock = jest.spyOn(global, "fetch").mockResolvedValueOnce(new Response(JSON.stringify({ data: { name: "Minimal creator", publicStats: {} } }), { status: 200 }));
    window.history.pushState({}, "", "/profile/user-minimal");
    renderAssistant();
    fireEvent.click(screen.getByRole("button", { name: "Open platform assistant" }));
    const panel = screen.getByLabelText("Platform guide assistant");
    fireEvent.change(within(panel).getByPlaceholderText("Ask how to use the platform…"), { target: { value: "summarize this page" } });
    fireEvent.click(within(panel).getByRole("button", { name: "Send a support question" }));
    expect(await within(panel).findByText(/Minimal creator.*No public introduction yet/i)).toBeInTheDocument();
    fetchMock.mockRestore();
    window.history.pushState({}, "", "/");
  });

  it("summarizes the current project even when the supplemental endpoint has no data", async () => {
    const fetchMock = jest.spyOn(global, "fetch")
      .mockResolvedValueOnce(new Response(JSON.stringify({ data: { title: "Green project", description: "Planting trees.", _count: { campaigns: 2, blog_posts: 1, rewards: 0 } } }), { status: 200 }));
    window.history.pushState({}, "", "/projects/green-project");
    renderAssistant();
    fireEvent.click(screen.getByRole("button", { name: "Open platform assistant" }));
    const panel = screen.getByLabelText("Platform guide assistant");
    fireEvent.change(within(panel).getByPlaceholderText("Ask how to use the platform…"), { target: { value: "summarize this page" } });
    fireEvent.click(within(panel).getByRole("button", { name: "Send a support question" }));
    expect(await within(panel).findByText(/Green project/)).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith("/api/public/entities/project/green-project", { cache: "no-store" });
    fetchMock.mockRestore();
    window.history.pushState({}, "", "/");
  });
});
