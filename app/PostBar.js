// The row under every post on the Home page. The starting counts are sample numbers; what you do here
// adds to them and lasts until the page is left.
import { useState } from "react";
import Icon from "./Icon";

const DP = "/profile.jpg?v=2";
// the same post always gets the same sample number
const pick = (id, salt, low, range) => low + ([...id + salt].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7) % range);

export default function PostBar({ id, likes = pick(id, "l", 12, 240), comments = pick(id, "c", 1, 28), reposts = pick(id, "r", 1, 14), liked, onLike, text }) {
  const [reposted, setReposted] = useState(false);
  const [writing, setWriting] = useState(false);
  const [draft, setDraft] = useState("");
  const [mine, setMine] = useState([]);
  const [note, setNote] = useState("");
  const add = (e) => {
    e.preventDefault();
    if (!draft.trim()) return;
    setMine([...mine, draft.trim()]);
    setDraft("");
  };
  async function send() {
    try { await navigator.clipboard.writeText(text); setNote("Post text copied"); }
    catch { setNote("Could not copy"); }
  }
  return (
    // clicks here must not open the job behind the post
    <div className="bar-wrap" onClick={(e) => e.stopPropagation()}>
      <footer className="postbar">
        <img className="postbar-dp" src={DP} alt="" /><span className="caret" aria-hidden="true">▾</span>
        <button type="button" className={liked ? "on" : ""} aria-pressed={!!liked} aria-label="Like" title="Like" onClick={onLike}><Icon name="thumb" size={20} />{likes + (liked ? 1 : 0)}</button>
        <button type="button" aria-expanded={writing} aria-label="Comment" title="Comment" onClick={() => setWriting(!writing)}><Icon name="message" size={20} />{comments + mine.length}</button>
        <button type="button" className={reposted ? "reposted" : ""} aria-pressed={reposted} aria-label="Repost" title="Repost" onClick={() => setReposted(!reposted)}><Icon name="repost" size={20} />{reposts + (reposted ? 1 : 0)}</button>
        <button type="button" aria-label="Send" title="Copy the post to send it" onClick={send}><Icon name="send" size={20} /></button>
        <span className="reacts" aria-hidden="true"><i>👍</i><i>👏</i><i>❤️</i></span>
      </footer>
      {note && <small role="status">{note}</small>}
      {writing && (
        <div className="postbar-comments">
          <form onSubmit={add}>
            <img className="postbar-dp" src={DP} alt="" />
            <input aria-label="Add a comment" placeholder="Add a comment…" value={draft} onChange={(e) => setDraft(e.target.value)} autoFocus />
            <button className="pill">Post</button>
          </form>
          {mine.map((c, i) => <div key={i}><img className="postbar-dp" src={DP} alt="" /><p>{c}</p></div>)}
        </div>)}
    </div>);
}
