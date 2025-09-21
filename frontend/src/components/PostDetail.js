import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../App';
import { 
  ArrowLeft,
  ThumbsUp, 
  ThumbsDown, 
  MessageSquare,
  Calendar,
  User,
  ExternalLink,
  Tags,
  Send,
  Edit,
  Trash2,
  Flag
} from 'lucide-react';
import axios from 'axios';

const PostDetail = () => {
  const { type, id } = useParams();
  const { API, user } = useAuth();
  const navigate = useNavigate();
  const [post, setPost] = useState(null);
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newComment, setNewComment] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);

  useEffect(() => {
    fetchPost();
    fetchComments();
  }, [type, id]);

  const fetchPost = async () => {
    try {
      const endpoint = type === 'research' ? 'research' : 'social';
      const response = await axios.get(`${API}/${endpoint}/${id}`);
      setPost(response.data);
    } catch (error) {
      console.error('Error fetching post:', error);
      if (error.response?.status === 404) {
        navigate('/404');
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchComments = async () => {
    try {
      const response = await axios.get(`${API}/comments/${id}?post_type=${type}`);
      setComments(response.data);
    } catch (error) {
      console.error('Error fetching comments:', error);
    }
  };

  const handleVote = async (postId, voteType) => {
    try {
      await axios.post(`${API}/vote`, {
        post_id: postId,
        post_type: type,
        vote_type: voteType
      });
      fetchPost();
    } catch (error) {
      console.error('Error voting:', error);
    }
  };

  const handleCommentVote = async (commentId, voteType) => {
    try {
      await axios.post(`${API}/vote`, {
        post_id: commentId,
        post_type: 'comment',
        vote_type: voteType
      });
      fetchComments();
    } catch (error) {
      console.error('Error voting on comment:', error);
    }
  };

  const handleSubmitComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    setSubmittingComment(true);
    try {
      await axios.post(`${API}/comments`, {
        content: newComment,
        post_id: id,
        post_type: type
      });
      setNewComment('');
      fetchComments();
      fetchPost(); // Refresh to update comment count
    } catch (error) {
      console.error('Error submitting comment:', error);
    } finally {
      setSubmittingComment(false);
    }
  };

  if (loading) {
    return (
      <div className="container py-8">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="h-64 bg-gray-200 rounded-lg"></div>
        </div>
      </div>
    );
  }

  if (!post) {
    return (
      <div className="container py-8">
        <div className="card text-center py-12">
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Post Not Found</h2>
          <p className="text-gray-600 mb-4">The post you're looking for doesn't exist.</p>
          <Link to={`/${type}`} className="btn-primary">
            <ArrowLeft className="w-4 h-4" />
            Go Back
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container py-8 max-w-4xl">
      {/* Navigation */}
      <div className="mb-6">
        <Link 
          to={`/${type}`} 
          className="flex items-center gap-2 text-teal-600 hover:text-teal-700 font-medium"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to {type === 'research' ? 'Research' : 'Community'}
        </Link>
      </div>

      {/* Post Content */}
      <div className="card mb-6">
        <div className="flex items-start justify-between mb-4">
          <div className="flex-1">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">
              {post.title}
            </h1>
            
            {/* Research Abstract */}
            {type === 'research' && post.abstract && (
              <div className="bg-gray-50 p-4 rounded-lg mb-4">
                <h3 className="font-semibold text-gray-900 mb-2">Abstract</h3>
                <p className="text-gray-700 italic">{post.abstract}</p>
              </div>
            )}

            {/* Post Content */}
            <div className="prose max-w-none">
              <div className="text-gray-700 leading-relaxed whitespace-pre-wrap">
                {post.content}
              </div>
            </div>
          </div>
        </div>

        {/* Post Meta */}
        <div className="post-meta">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1">
              <User className="w-4 h-4" />
              <span>{post.author_name}</span>
            </div>
            <div className="flex items-center gap-1">
              <Calendar className="w-4 h-4" />
              <span>{new Date(post.created_at).toLocaleDateString()}</span>
            </div>
            {type === 'research' && post.google_scholar_link && (
              <a
                href={post.google_scholar_link}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 text-teal-600 hover:text-teal-700"
              >
                <ExternalLink className="w-4 h-4" />
                <span>Google Scholar</span>
              </a>
            )}
          </div>
        </div>

        {/* Categories and Tags */}
        {(post.categories?.length > 0 || post.tags?.length > 0) && (
          <div className="flex flex-wrap gap-2 mb-4">
            {post.categories?.map((category, index) => (
              <span key={index} className="badge">
                {category}
              </span>
            ))}
            {post.tags?.map((tag, index) => (
              <span key={index} className="badge secondary">
                #{tag}
              </span>
            ))}
          </div>
        )}

        {/* Post Actions */}
        <div className="post-actions">
          <button
            onClick={() => handleVote(post.id, 'up')}
            className="vote-button"
          >
            <ThumbsUp className="w-4 h-4" />
            {post.upvotes}
          </button>
          <button
            onClick={() => handleVote(post.id, 'down')}
            className="vote-button"
          >
            <ThumbsDown className="w-4 h-4" />
            {post.downvotes}
          </button>
          <div className="vote-button cursor-default">
            <MessageSquare className="w-4 h-4" />
            {comments.length} Comments
          </div>
          <button className="vote-button">
            <Flag className="w-4 h-4" />
            Report
          </button>
        </div>
      </div>

      {/* Comments Section */}
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-gray-900">
            Comments ({comments.length})
          </h2>
        </div>

        {/* Comment Form */}
        <div className="card">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 bg-gradient-to-br from-teal-100 to-cyan-100 rounded-full flex items-center justify-center">
              <span className="text-sm font-medium text-teal-700">
                {user?.full_name?.charAt(0) || 'U'}
              </span>
            </div>
            <form onSubmit={handleSubmitComment} className="flex-1">
              <textarea
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Share your thoughts or ask a question..."
                className="form-textarea mb-3"
                rows="3"
                required
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={submittingComment || !newComment.trim()}
                  className="btn-primary disabled:opacity-50"
                >
                  {submittingComment ? (
                    <>
                      <div className="loading-spinner"></div>
                      Posting...
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      Post Comment
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Comments List */}
        <div className="space-y-4">
          {comments.length > 0 ? (
            comments.map((comment) => (
              <div key={comment.id} className="card">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 bg-gradient-to-br from-gray-100 to-gray-200 rounded-full flex items-center justify-center">
                    <span className="text-sm font-medium text-gray-700">
                      {comment.author_name.charAt(0)}
                    </span>
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="font-medium text-gray-900">{comment.author_name}</span>
                      <span className="text-gray-400">·</span>
                      <span className="text-sm text-gray-500">
                        {new Date(comment.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-gray-700 mb-3 whitespace-pre-wrap">
                      {comment.content}
                    </p>
                    <div className="flex items-center gap-4">
                      <button
                        onClick={() => handleCommentVote(comment.id, 'up')}
                        className="vote-button text-xs"
                      >
                        <ThumbsUp className="w-3 h-3" />
                        {comment.upvotes}
                      </button>
                      <button
                        onClick={() => handleCommentVote(comment.id, 'down')}
                        className="vote-button text-xs"
                      >
                        <ThumbsDown className="w-3 h-3" />
                        {comment.downvotes}
                      </button>
                      <button className="vote-button text-xs">
                        Reply
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="card text-center py-8">
              <MessageSquare className="w-8 h-8 text-gray-400 mx-auto mb-2" />
              <p className="text-gray-600">No comments yet. Be the first to share your thoughts!</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PostDetail;