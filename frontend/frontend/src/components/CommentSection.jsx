import { useEffect, useState, useContext } from "react";
import API from "../api/axios";
import { AuthContext } from "../context/AuthContext";

const CommentSection = ({ type, entityId }) => {

  const [openReplies, setOpenReplies] = useState({});
  const [reply, setReply] = useState("");
  const [replyTo, setReplyTo] = useState(null);
  const { user } = useContext(AuthContext);
  const [comments, setComments] = useState([]);
  const [content, setContent] = useState("");

  const headers = {
    Authorization: "Bearer " + localStorage.getItem("token")
  };

  useEffect(() => {
    fetchComments();
  }, [entityId]);

  const fetchComments = async () => {
    const res = await API.get(
      `/comments/${type}/${entityId}`,
      { headers }
    );
    setComments(res.data);
  };

const toggleReplies = (commentId) => {
  setOpenReplies(prev => ({
    ...prev,
    [commentId]: !prev[commentId]
  }));
};

const addComment = async () => {

  if (!content.trim()) return;

  await API.post(
    "/comments",
    {
      content,
      [`${type}Id`]: entityId   // ✅ NO parentCommentId
    },
    { headers }
  );

  setContent("");
  fetchComments();
};


const addReply = async (commentId) => {

  if (!reply.trim()) return;

  await API.post(
    "/comments",
    {
      content: reply,
      parentCommentId: commentId,   // ✅ correct here
      [`${type}Id`]: entityId
    },
    { headers }
  );

  setReply("");
  setReplyTo(null);
  fetchComments();
}; 

const deleteComment = async (id) => {
    await API.delete(`/comments/${id}`, { headers });
    fetchComments();
  };
const mainComments = comments.filter(c => !c.parentCommentId);

const getReplies = (commentId) =>
  comments.filter(c => String(c.parentCommentId) === String(commentId));
return (
  <div className="mt-10">

    <h3 className="text-lg font-semibold text-slate-800 dark:text-white mb-4">
      {type === "project" && "Project Discussion"}
      {type === "task" && "Task Discussion"}
      {type === "issue" && "Issue Discussion"}
    </h3>

    <textarea
      value={content}
      onChange={(e) => setContent(e.target.value)}
      placeholder="Write a comment..."
      className="w-full max-w-lg h-20 p-3 rounded-lg border 
                 border-slate-300 dark:border-slate-700
                 bg-white dark:bg-slate-800
                 text-slate-700 dark:text-slate-200
                 focus:outline-none focus:ring-2 focus:ring-blue-500
                 transition-colors duration-200"
    />

    <div className="mt-3">
      <button
        onClick={addComment}
        className="bg-blue-600 hover:bg-blue-700 
                   text-white px-4 py-2 rounded-lg text-sm 
                   transition"
      >
        Add Comment
      </button>
      
    </div>

    <div className="mt-6 space-y-4">
     {mainComments.map(c => {

  const replies = getReplies(c._id);

  return (
    <div
      key={c._id}
      className="p-4 rounded-xl border bg-slate-100 dark:bg-slate-900 border-slate-200 dark:border-slate-800"
    >

      {/* MAIN COMMENT */}
      <div className="flex justify-between items-center mb-1">
        <strong className="text-sm text-slate-800 dark:text-white">
          {c.userId?.name}
        </strong>

        {(c.userId?._id === user.id || user.role === "ADMIN") && (
          <button
            onClick={() => deleteComment(c._id)}
            className="text-red-600 text-xs"
          >
            Delete
          </button>
        )}
      </div>

      <p className="text-sm text-slate-600 dark:text-slate-300">
        {c.content}
      </p>

      {/* REPLY BUTTON */}
      <div className="flex gap-3 mt-2">
      <button
        onClick={() => setReplyTo(c._id)}
        className="text-blue-600 text-xs mt-2"
      >
        Reply
      </button>
      
      {/* REPLY INPUT */}
      {replyTo === c._id && (
        <div className="mt-2 flex gap-2">
          <input
            value={reply}
            onChange={(e) => setReply(e.target.value)}
            className="border px-2 py-1 text-sm rounded"
          />
          <button
            onClick={() => addReply(c._id)}
            className="bg-blue-600 text-white px-2 py-1 text-xs rounded"
          >
            Send
          </button>
        </div>
      )}
      
      
      {/* VIEW REPLIES BUTTON */}
        {replies.length > 0 && (
          <button
            onClick={() => toggleReplies(c._id)}
            className="text-xs text-blue-500 mt-2"
          >
            {openReplies[c._id]
              ? "Hide replies"
              : `View replies (${replies.length})`}
          </button>
        )}</div>
        {openReplies[c._id] && (
      <div className="ml-6 mt-3 space-y-2 border-l pl-3">
        {replies.map(r => (
          <div
            key={r._id}
            className="bg-white dark:bg-slate-800 p-2 rounded flex justify-between items-start"
          >
            <div>
              <strong className="text-xs">{r.userId?.name}</strong>
              <p className="text-sm">{r.content}</p>
            </div>

            {/* DELETE REPLY BUTTON */}
            {(r.userId?._id === user.id || user.role === "ADMIN") && (
              <button
                onClick={() => deleteComment(r._id)}
                className="text-red-500 text-xs ml-2"
              >
                Delete
              </button>
            )}
          </div>
        ))}
      </div>
    )}

    </div>
  );
})} 
    </div>

  </div>
);
};

export default CommentSection;