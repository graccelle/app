import React, { useState, useEffect } from 'react';
import { useAuth } from '../App';
import { Link } from 'react-router-dom';
import { 
  Users, 
  Plus, 
  Search, 
  Filter, 
  ThumbsUp, 
  ThumbsDown, 
  MessageSquare,
  Calendar,
  User,
  Heart,
  Share2,
  Bookmark,
  TrendingUp
} from 'lucide-react';
import axios from 'axios';

const Social = () => {
  const { API } = useAuth();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [categories, setCategories] = useState([]);

  const [newPost, setNewPost] = useState({
    title: '',
    content: '',
    categories: []
  });

  useEffect(() => {
    fetchSocialPosts();
    fetchCategories();
  }, []);

  const fetchSocialPosts = async () => {
    try {
      const response = await axios.get(`${API}/social`);
      setPosts(response.data);
    } catch (error) {
      console.error('Error fetching social posts:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const response = await axios.get(`${API}/categories`);
      setCategories(response.data.nursing_specializations || []);
    } catch (error) {
      console.error('Error fetching categories:', error);
    }
  };

  const handleCreatePost = async (e) => {
    e.preventDefault();
    try {
      const postData = {
        ...newPost,
        categories: newPost.categories.filter(cat => cat.trim())
      };
      
      await axios.post(`${API}/social`, postData);
      setShowCreateModal(false);
      setNewPost({
        title: '',
        content: '',
        categories: []
      });
      fetchSocialPosts();
    } catch (error) {
      console.error('Error creating social post:', error);
    }
  };

  const handleVote = async (postId, voteType) => {
    try {
      await axios.post(`${API}/vote`, {
        post_id: postId,
        post_type: 'social',
        vote_type: voteType
      });
      fetchSocialPosts();
    } catch (error) {
      console.error('Error voting:', error);
    }
  };

  const filteredPosts = posts.filter(post => {
    const matchesSearch = post.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         post.content.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = !selectedCategory || post.categories.includes(selectedCategory);
    return matchesSearch && matchesCategory;
  });

  if (loading) {
    return (
      <div className="container py-8">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-32 bg-gray-200 rounded-lg"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="page-title flex items-center gap-2">
            <Users className="w-8 h-8 text-blue-600" />
            Community Discussions
          </h1>
          <p className="page-subtitle">
            Connect, share experiences, and engage with fellow nursing professionals
          </p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="btn-primary"
        >
          <Plus className="w-4 h-4" />
          Create Post
        </button>
      </div>

      {/* Search and Filter */}
      <div className="card mb-6">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="w-5 h-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search discussions..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="form-input pl-10"
            />
          </div>
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-gray-400" />
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="form-input min-w-48"
            >
              <option value="">All Specializations</option>
              {categories.map(category => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Trending Topics */}
      <div className="card mb-6">
        <div className="flex items-center gap-2 mb-3">
          <TrendingUp className="w-5 h-5 text-orange-500" />
          <h3 className="font-semibold text-gray-900">Trending Topics</h3>
        </div>
        <div className="flex flex-wrap gap-2">
          {['Patient Safety', 'Burnout Prevention', 'New Protocols', 'Career Development', 'Technology in Nursing'].map((topic, index) => (
            <button
              key={index}
              onClick={() => setSearchTerm(topic)}
              className="badge hover:bg-teal-100 cursor-pointer transition-colors"
            >
              {topic}
            </button>
          ))}
        </div>
      </div>

      {/* Social Posts */}
      <div className="space-y-6">
        {filteredPosts.length > 0 ? (
          filteredPosts.map((post) => (
            <div key={post.id} className="post-card">
              <div className="flex items-start gap-3 mb-4">
                <div className="w-10 h-10 bg-gradient-to-br from-blue-100 to-cyan-100 rounded-full flex items-center justify-center">
                  <span className="text-sm font-medium text-blue-700">
                    {post.author_name.charAt(0)}
                  </span>
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-medium text-gray-900">{post.author_name}</span>
                    <span className="text-gray-400">·</span>
                    <span className="text-sm text-gray-500">
                      {new Date(post.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  <Link to={`/post/social/${post.id}`}>
                    <h2 className="post-title hover:text-blue-600 transition-colors mb-2">
                      {post.title}
                    </h2>
                  </Link>
                  <p className="post-content">
                    {post.content.length > 300 
                      ? `${post.content.substring(0, 300)}...` 
                      : post.content
                    }
                  </p>
                </div>
              </div>

              {/* Categories */}
              {post.categories.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-4">
                  {post.categories.map((category, index) => (
                    <span key={index} className="badge">
                      {category}
                    </span>
                  ))}
                </div>
              )}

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
                <Link to={`/post/social/${post.id}`} className="vote-button">
                  <MessageSquare className="w-4 h-4" />
                  {post.comments_count || 0} Comments
                </Link>
                <button className="vote-button">
                  <Share2 className="w-4 h-4" />
                  Share
                </button>
                <button className="vote-button">
                  <Bookmark className="w-4 h-4" />
                  Save
                </button>
              </div>
            </div>
          ))
        ) : (
          <div className="card text-center py-12">
            <Users className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No discussions found</h3>
            <p className="text-gray-600 mb-4">
              {searchTerm || selectedCategory 
                ? "Try adjusting your search or filter criteria"
                : "Start a conversation with the nursing community"
              }
            </p>
            <button
              onClick={() => setShowCreateModal(true)}
              className="btn-primary"
            >
              <Plus className="w-4 h-4" />
              Create Post
            </button>
          </div>
        )}
      </div>

      {/* Create Post Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-xl w-full max-h-[90vh] overflow-y-auto relative z-10">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold text-gray-900">Create Discussion</h2>
                <button
                  onClick={() => setShowCreateModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  ×
                </button>
              </div>

              <form onSubmit={handleCreatePost} className="space-y-6">
                <div className="form-group">
                  <label className="form-label">Discussion Title</label>
                  <input
                    type="text"
                    value={newPost.title}
                    onChange={(e) => setNewPost(prev => ({ ...prev, title: e.target.value }))}
                    className="form-input"
                    placeholder="What would you like to discuss?"
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Content</label>
                  <textarea
                    value={newPost.content}
                    onChange={(e) => setNewPost(prev => ({ ...prev, content: e.target.value }))}
                    className="form-textarea"
                    placeholder="Share your thoughts, experiences, or questions..."
                    rows="6"
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Relevant Specializations</label>
                  <select
                    multiple
                    value={newPost.categories}
                    onChange={(e) => {
                      const values = Array.from(e.target.selectedOptions, option => option.value);
                      setNewPost(prev => ({ ...prev, categories: values }));
                    }}
                    className="form-input"
                  >
                    {categories.map(category => (
                      <option key={category} value={category}>{category}</option>
                    ))}
                  </select>
                  <p className="text-xs text-gray-500 mt-1">Hold Ctrl/Cmd to select multiple</p>
                </div>

                <div className="flex gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    className="btn-secondary flex-1"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn-primary flex-1"
                  >
                    <Users className="w-4 h-4" />
                    Post Discussion
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Social;