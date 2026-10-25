import React from "react";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import FeudComments from "../FeudComments";
import {
  commentThreadDelete,
  commentThreadGet,
  commentThreadLike,
  commentThreadPost,
} from "../../api/commentThreadService";

jest.mock("../BeanheadAvatar", () => ({ BeanheadAvatar: () => null }));
jest.mock("../../api/commentThreadService", () => ({
  commentThreadGet: jest.fn(),
  commentThreadPost: jest.fn(),
  commentThreadLike: jest.fn(),
  commentThreadDelete: jest.fn(),
  gifSearch: jest.fn(),
}));

const T0 = Date.UTC(2026, 8, 1, 12, 0, 0);
const MINUTE = 60 * 1000;

const player = (id, username) => ({ type: "player", player_id: id, user_id: 0, username });

// Shaped like the live thread endpoint: flat lists, unset ids come back as 0.
const THREAD = {
  items: [
    {
      id: 3,
      feud_id: 50,
      parent_comment_id: 0,
      depth: 0,
      created_at: T0 + 2 * MINUTE,
      is_deleted: false,
      author: player(10, "al"),
      message: "Newest but unliked",
      media: null,
      like_count: 0,
      reply_count: 0,
      host_reply_message: "Friday at noon",
      host_reply_at: T0 + 3 * MINUTE,
    },
    {
      id: 2,
      feud_id: 50,
      parent_comment_id: 1,
      depth: 1,
      created_at: T0 + MINUTE,
      is_deleted: false,
      author: player(20, "bea"),
      message: "Agreed @al",
      media: null,
      like_count: 0,
      reply_count: 0,
    },
    {
      id: 1,
      feud_id: 50,
      parent_comment_id: 0,
      depth: 0,
      created_at: T0,
      is_deleted: false,
      author: player(20, "bea"),
      message: "Can you ship abroad @Feud?",
      media: null,
      like_count: 2,
      reply_count: 1,
      admin_reply_message: "We ship worldwide",
      admin_reply_at: T0 + 30 * 1000,
      admin_username_snapshot: "Blaise from FEUD",
    },
  ],
  likes: [
    { comment_id: 1, type: "player", player_id: 10, user_id: 0, username: "al" },
    { comment_id: 1, type: "host", player_id: 0, user_id: 7, username: "hosty" },
  ],
  legacy_followups: [],
};

function renderComments(props = {}) {
  return render(
    <FeudComments
      feudId={50}
      feudRef="f-50"
      feudActive
      hostUser={{ id: 7, username: "hosty", avatar: null }}
      player={{ id: 10, token: "session", username: "al" }}
      {...props}
    />
  );
}

const renderedOrder = () =>
  screen.getAllByTestId(/^comment-\d+$/).map((el) => el.getAttribute("data-testid").replace("comment-", ""));

const commentBox = (id) => screen.getByTestId(`comment-${id}`);

beforeEach(() => {
  jest.clearAllMocks();
  commentThreadGet.mockResolvedValue(THREAD);
  commentThreadPost.mockResolvedValue({ id: 99 });
  commentThreadLike.mockResolvedValue({ liked: true, like_count: 1 });
  commentThreadDelete.mockResolvedValue({ deleted: true });
  Element.prototype.scrollIntoView = jest.fn();
});

describe("FeudComments", () => {
  it("nests replies under their parent and sorts top-level comments by likes, then by newest", async () => {
    renderComments();
    await screen.findByText(/Can you ship abroad/);

    expect(renderedOrder()).toEqual(["1", "2", "3"]);

    fireEvent.click(screen.getByRole("tab", { name: "New" }));
    expect(renderedOrder()).toEqual(["3", "1", "2"]);
  });

  it("shows who liked a comment and highlights tags", async () => {
    renderComments();
    await screen.findByText(/Can you ship abroad/);

    expect(screen.getByRole("button", { name: "Liked by al, hosty" })).toBeInTheDocument();
    expect(within(commentBox("1")).getByText("@Feud")).toHaveClass("text-orange-500");
    expect(within(commentBox("2")).getByText("@al")).toHaveClass("text-orange-600");
  });

  it("shows a player's uploaded profile picture on their comments", async () => {
    commentThreadGet.mockResolvedValue({
      ...THREAD,
      player_pictures: [{ player_id: 20, picture: { url: "https://cdn.example/bea.png" } }],
    });
    renderComments();
    await screen.findByText(/Can you ship abroad/);

    const beaPicture = 'img[src="https://cdn.example/bea.png"]';
    expect(commentBox("2").querySelector(beaPicture)).not.toBeNull();
    expect(commentBox("3").querySelector(beaPicture)).toBeNull();
  });

  it("keeps old Ask the Host answers visible under their question", async () => {
    renderComments();
    expect(await screen.findByText("Friday at noon")).toBeInTheDocument();
  });

  it("posts a top-level comment as the registered player", async () => {
    renderComments();
    await screen.findByText(/Can you ship abroad/);

    userEvent.type(screen.getByPlaceholderText("Add a comment"), "Good luck everyone");
    fireEvent.click(screen.getByRole("button", { name: "Comment" }));

    await waitFor(() =>
      expect(commentThreadPost).toHaveBeenCalledWith(
        expect.objectContaining({
          feudId: 50,
          message: "Good luck everyone",
          parentCommentId: null,
          playerId: 10,
          playerToken: "session",
        })
      )
    );
    await waitFor(() => expect(commentThreadGet).toHaveBeenCalledTimes(2));
  });

  it("replies to a comment", async () => {
    renderComments();
    await screen.findByText(/Can you ship abroad/);

    fireEvent.click(within(commentBox("1")).getAllByRole("button", { name: "Reply" })[0]);
    const replyBox = screen.getByPlaceholderText("Write a reply");
    userEvent.type(replyBox, "Me too");
    fireEvent.keyDown(replyBox, { key: "Enter", ctrlKey: true });

    await waitFor(() =>
      expect(commentThreadPost).toHaveBeenCalledWith(expect.objectContaining({ parentCommentId: "1", message: "Me too" }))
    );
  });

  it("likes a comment as the player", async () => {
    renderComments();
    await screen.findByText("Newest but unliked");

    const likeButton = within(commentBox("3")).getAllByRole("button", { name: "Like" })[0];
    fireEvent.click(likeButton);

    await waitFor(() =>
      expect(commentThreadLike).toHaveBeenCalledWith(
        expect.objectContaining({ feudId: 50, commentId: "3", playerId: 10, playerToken: "session" })
      )
    );
  });

  it("lets players delete only their own comments", async () => {
    window.confirm = jest.fn(() => true);
    renderComments();
    await screen.findByText(/Can you ship abroad/);

    const deleteButtons = screen.getAllByRole("button", { name: "Delete" });
    expect(deleteButtons).toHaveLength(1);

    fireEvent.click(deleteButtons[0]);
    await waitFor(() =>
      expect(commentThreadDelete).toHaveBeenCalledWith(expect.objectContaining({ commentId: "3", playerId: 10 }))
    );
  });

  it("asks visitors to register and disables likes", async () => {
    renderComments({ player: null });
    await screen.findByText(/Can you ship abroad/);

    expect(screen.getByText("Register as a player on this Feud to comment, reply and like.")).toBeInTheDocument();
    expect(screen.queryByPlaceholderText("Add a comment")).toBeNull();
    within(commentBox("3"))
      .getAllByRole("button", { name: "Like" })
      .forEach((button) => expect(button).toBeDisabled());
  });

  it("outlines the comment a notification links to", async () => {
    renderComments({ highlightedCommentId: "2" });
    await screen.findByText("Agreed");

    await waitFor(() => expect(commentBox("2")).toHaveAttribute("data-highlighted", "true"));
  });

  it("sends a reply to the Feud team's answer to the admin panel", async () => {
    renderComments();
    await screen.findByText("We ship worldwide");

    // In comment 1: its own Reply, then the Feud answer's Reply, then reply 2's.
    fireEvent.click(within(commentBox("1")).getAllByRole("button", { name: "Reply" })[1]);
    const replyBox = screen.getByPlaceholderText("Reply to the Feud team");
    userEvent.type(replyBox, "Even to Cyprus?");
    fireEvent.keyDown(replyBox, { key: "Enter", ctrlKey: true });

    await waitFor(() =>
      expect(commentThreadPost).toHaveBeenCalledWith(
        expect.objectContaining({ parentCommentId: "1", message: "Even to Cyprus?", toAdmin: true })
      )
    );
  });

  it("suggests the host when tagging, even with an @-prefixed username", async () => {
    renderComments({ hostUser: { id: 7, username: "@hosty", avatar: null } });
    await screen.findByText(/Can you ship abroad/);

    userEvent.type(screen.getByPlaceholderText("Add a comment"), "@ho");

    expect(await screen.findByRole("option", { name: /@hosty/ })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: /@@hosty/ })).toBeNull();
  });

  it("colors player names", async () => {
    renderComments();
    await screen.findByText(/Can you ship abroad/);

    const name = within(commentBox("2")).getAllByText("bea")[0];
    expect(name.className).toMatch(/text-(red|blue|green|amber|pink|indigo|teal|orange|cyan)-(500|600)/);
  });
});
