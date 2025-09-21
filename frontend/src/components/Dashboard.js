import React, { useState, useEffect } from 'react';
import { useAuth } from '../App';
import { Link } from 'react-router-dom';
import { 
  FlaskConical, 
  Users, 
  GraduationCap, 
  MessageCircle,
  TrendingUp,
  Activity,
  BookOpen,
  Star,
  ArrowRight,
  Calendar,
  Clock,
  Award
} from 'lucide-react';
import axios from 'axios';

const Dashboard = () => {
  const { user, API } = useAuth();
  const [stats, setStats] = useState(null);
  const [recentResearch, setRecentResearch] = useState([]);
  const [recentSocial, setRecentSocial] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [statsRes, researchRes, socialRes] = await Promise.all([
        axios.get(`${API}/dashboard/stats`),
        axios.get(`${API}/research?limit=3`),
        axios.get(`${API}/social?limit=3`)
      ]);

      setStats(statsRes.data);
      setRecentResearch(researchRes.data);
      setRecentSocial(socialRes.data);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="container py-8">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 mb-8">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-32 bg-gray-200 rounded-lg"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const quickActions = [
    {
      title: 'Share Research',
      description: 'Publish your latest findings',
      icon: FlaskConical,
      link: '/research',
      color: 'from-emerald-500 to-teal-500'
    },
    {
      title: 'Join Discussion',
      description: 'Connect with the community',
      icon: Users,
      link: '/social',
      color: 'from-blue-500 to-cyan-500'
    },
    {
      title: 'Take Course',
      description: 'Continue your education',
      icon: GraduationCap,
      link: '/courses',
      color: 'from-purple-500 to-indigo-500'
    },
    {
      title: 'Ask AI',
      description: 'Get instant nursing help',
      icon: MessageCircle,
      link: '/chat',
      color: 'from-amber-500 to-orange-500'
    }
  ];

  return (
    <div className="container py-8">
      <div className="mb-8">
        <h1 className="page-title">
          Welcome back, {user?.full_name?.split(' ')[0]}! 👋
        </h1>
        <p className="page-subtitle">
          Here's what's happening in your nursing community today
        </p>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="card">
          <div className="flex items-center justify-between mb-2">
            <div className="w-10 h-10 bg-gradient-to-br from-emerald-100 to-teal-100 rounded-lg flex items-center justify-center">
              <FlaskConical className="w-5 h-5 text-emerald-600" />
            </div>
            <TrendingUp className="w-4 h-4 text-gray-400" />
          </div>
          <h3 className="text-2xl font-bold text-gray-900">
            {stats?.user_stats?.research_posts || 0}
          </h3>
          <p className="text-sm text-gray-600">Your Research Posts</p>
        </div>

        <div className="card">
          <div className="flex items-center justify-between mb-2">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-100 to-cyan-100 rounded-lg flex items-center justify-center">
              <Users className="w-5 h-5 text-blue-600" />
            </div>
            <Activity className="w-4 h-4 text-gray-400" />
          </div>
          <h3 className="text-2xl font-bold text-gray-900">
            {stats?.user_stats?.social_posts || 0}
          </h3>
          <p className="text-sm text-gray-600">Community Posts</p>
        </div>

        <div className="card">
          <div className="flex items-center justify-between mb-2">
            <div className="w-10 h-10 bg-gradient-to-br from-purple-100 to-indigo-100 rounded-lg flex items-center justify-center">
              <BookOpen className="w-5 h-5 text-purple-600" />
            </div>
            <Star className="w-4 h-4 text-gray-400" />
          </div>
          <h3 className="text-2xl font-bold text-gray-900">
            {stats?.user_stats?.comments || 0}
          </h3>
          <p className="text-sm text-gray-600">Your Comments</p>
        </div>

        <div className="card">
          <div className="flex items-center justify-between mb-2">
            <div className="w-10 h-10 bg-gradient-to-br from-amber-100 to-orange-100 rounded-lg flex items-center justify-center">
              <Award className="w-5 h-5 text-amber-600" />
            </div>
            <TrendingUp className="w-4 h-4 text-gray-400" />
          </div>
          <h3 className="text-2xl font-bold text-gray-900">
            {stats?.platform_stats?.total_users || 0}
          </h3>
          <p className="text-sm text-gray-600">Community Members</p>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="mb-8">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {quickActions.map((action, index) => {
            const Icon = action.icon;
            return (
              <Link
                key={index}
                to={action.link}
                className="card hover:scale-105 transition-all duration-300 group"
              >
                <div className={`w-12 h-12 bg-gradient-to-br ${action.color} rounded-xl flex items-center justify-center mb-3`}>
                  <Icon className="w-6 h-6 text-white" />
                </div>
                <h3 className="font-semibold text-gray-900 mb-1">{action.title}</h3>
                <p className="text-sm text-gray-600 mb-3">{action.description}</p>
                <div className="flex items-center text-teal-600 group-hover:text-teal-700">
                  <span className="text-sm font-medium">Get started</span>
                  <ArrowRight className="w-4 h-4 ml-1 group-hover:translate-x-1 transition-transform" />
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Recent Research */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-gray-900">Latest Research</h2>
            <Link to="/research" className="text-teal-600 hover:text-teal-700 text-sm font-medium">
              View all
            </Link>
          </div>
          <div className="space-y-4">
            {recentResearch.length > 0 ? (
              recentResearch.map((post) => (
                <div key={post.id} className="card">
                  <h3 className="font-semibold text-gray-900 mb-2 line-clamp-2">
                    {post.title}
                  </h3>
                  <p className="text-sm text-gray-600 mb-3 line-clamp-2">
                    {post.abstract || post.content}
                  </p>
                  <div className="flex items-center justify-between text-xs text-gray-500">
                    <span>by {post.author_name}</span>
                    <div className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {new Date(post.created_at).toLocaleDateString()}
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="card text-center py-8">
                <FlaskConical className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                <p className="text-gray-600">No research posts yet</p>
                <Link to="/research" className="text-teal-600 hover:text-teal-700 text-sm font-medium">
                  Share your first research
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Recent Social */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-gray-900">Community Discussions</h2>
            <Link to="/social" className="text-teal-600 hover:text-teal-700 text-sm font-medium">
              View all
            </Link>
          </div>
          <div className="space-y-4">
            {recentSocial.length > 0 ? (
              recentSocial.map((post) => (
                <div key={post.id} className="card">
                  <h3 className="font-semibold text-gray-900 mb-2 line-clamp-2">
                    {post.title}
                  </h3>
                  <p className="text-sm text-gray-600 mb-3 line-clamp-2">
                    {post.content}
                  </p>
                  <div className="flex items-center justify-between text-xs text-gray-500">
                    <span>by {post.author_name}</span>
                    <div className="flex items-center gap-3">
                      <span>{post.upvotes} upvotes</span>
                      <div className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {new Date(post.created_at).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="card text-center py-8">
                <Users className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                <p className="text-gray-600">No discussions yet</p>
                <Link to="/social" className="text-teal-600 hover:text-teal-700 text-sm font-medium">
                  Start a conversation
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;