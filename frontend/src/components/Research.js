import React, { useState, useEffect } from 'react';
import { useAuth } from '../App';
import { Link } from 'react-router-dom';
import { 
  FlaskConical, 
  Plus, 
  Search, 
  Filter, 
  ExternalLink, 
  ThumbsUp, 
  ThumbsDown, 
  MessageSquare,
  Calendar,
  User,
  Tags,
  FileText,
  BookOpen
} from 'lucide-react';
import axios from 'axios';

const Research = () => {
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
    abstract: '',
    categories: [],
    tags: [],
    google_scholar_link: '',
    attachments: []
  });

  useEffect(() => {
    fetchResearchPosts();
    fetchCategories();
  }, []);

  const fetchResearchPosts = async () => {
    try {
      const response = await axios.get(`${API}/research`);
      setPosts(response.data);
    } catch (error) {
      console.error('Error fetching research posts:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const response = await axios.get(`${API}/categories`);
      setCategories(response.data.research_categories || []);
    } catch (error) {
      console.error('Error fetching categories:', error);
    }
  };

  const handleCreatePost = async (e) => {
    e.preventDefault();
    try {
      const postData = {
        ...newPost,
        categories: newPost.categories.filter(cat => cat.trim()),
        tags: newPost.tags.filter(tag => tag.trim())
      };
      
      await axios.post(`${API}/research`, postData);
      setShowCreateModal(false);
      setNewPost({
        title: '',
        content: '',
        abstract: '',
        categories: [],
        tags: [],
        google_scholar_link: '',
        attachments: []
      });
      fetchResearchPosts();
    } catch (error) {
      console.error('Error creating research post:', error);
    }
  };

  const handleVote = async (postId, voteType) => {
    try {
      await axios.post(`${API}/vote`, {
        post_id: postId,
        post_type: 'research',
        vote_type: voteType
      });
      fetchResearchPosts();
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
              <div key={i} className="h-48 bg-gray-200 rounded-lg"></div>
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
            <FlaskConical className="w-8 h-8 text-teal-600" />
            Research Collaboration
          </h1>
          <p className="page-subtitle">
            Share your research, discover new findings, and collaborate with nursing professionals
          </p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="btn-primary"
        >
          <Plus className="w-4 h-4" />
          Share Research
        </button>
      </div>

      {/* Search and Filter */}
      <div className="card mb-6">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="w-5 h-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search research posts..."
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
              <option value="">All Categories</option>
              {categories.map(category => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Research Posts */}
      <div className="space-y-6">
        {filteredPosts.length > 0 ? (
          filteredPosts.map((post) => (
            <div key={post.id} className="post-card">
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <Link to={`/post/research/${post.id}`}>
                    <h2 className="post-title hover:text-teal-600 transition-colors">
                      {post.title}
                    </h2>
                  </Link>
                  {post.abstract && (
                    <p className="text-gray-600 mb-3 italic">
                      <strong>Abstract:</strong> {post.abstract}
                    </p>
                  )}
                  <p className="post-content">
                    {post.content.length > 300 
                      ? `${post.content.substring(0, 300)}...` 
                      : post.content
                    }
                  </p>
                </div>
              </div>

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
                  {post.google_scholar_link && (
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
              {(post.categories.length > 0 || post.tags.length > 0) && (
                <div className="flex flex-wrap gap-2 mb-4">
                  {post.categories.map((category, index) => (
                    <span key={index} className="badge">
                      {category}
                    </span>
                  ))}
                  {post.tags.map((tag, index) => (
                    <span key={index} className="badge secondary">
                      #{tag}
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
                <Link to={`/post/research/${post.id}`} className="vote-button">
                  <MessageSquare className="w-4 h-4" />
                  Comments
                </Link>
              </div>
            </div>
          ))
        ) : (
          <div className="card text-center py-12">
            <FlaskConical className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No research posts found</h3>
            <p className="text-gray-600 mb-4">
              {searchTerm || selectedCategory 
                ? "Try adjusting your search or filter criteria"
                : "Be the first to share your research with the community"
              }
            </p>
            <button
              onClick={() => setShowCreateModal(true)}
              className="btn-primary"
            >
              <Plus className="w-4 h-4" />
              Share Research
            </button>
          </div>
        )}
      </div>

      {/* Create Post Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto relative z-10">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold text-gray-900">Share Research</h2>
                <button
                  onClick={() => setShowCreateModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  ×
                </button>
              </div>

              <form onSubmit={handleCreatePost} className="space-y-6">
                <div className="form-group">
                  <label className="form-label">
                    <FileText className="w-4 h-4 inline mr-2" />
                    Research Title
                  </label>
                  <input
                    type="text"
                    value={newPost.title}
                    onChange={(e) => setNewPost(prev => ({ ...prev, title: e.target.value }))}
                    className="form-input"
                    placeholder="Enter research title"
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Abstract (Optional)</label>
                  <textarea
                    value={newPost.abstract}
                    onChange={(e) => setNewPost(prev => ({ ...prev, abstract: e.target.value }))}
                    className="form-textarea"
                    placeholder="Brief summary of your research"
                    rows="3"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Content</label>
                  <textarea
                    value={newPost.content}
                    onChange={(e) => setNewPost(prev => ({ ...prev, content: e.target.value }))}
                    className="form-textarea"
                    placeholder="Detailed research content, methodology, findings, etc."
                    rows="8"
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">
                    <Tags className="w-4 h-4 inline mr-2" />
                    Categories
                  </label>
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

                <div className="form-group">
                  <label className="form-label">
                    <ExternalLink className="w-4 h-4 inline mr-2" />
                    Google Scholar Link (Optional)
                  </label>
                  <input
                    type="url"
                    value={newPost.google_scholar_link}
                    onChange={(e) => setNewPost(prev => ({ ...prev, google_scholar_link: e.target.value }))}
                    className="form-input"
                    placeholder="https://scholar.google.com/..."
                  />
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
                    <FlaskConical className="w-4 h-4" />
                    Share Research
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

export default Research;