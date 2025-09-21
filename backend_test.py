import requests
import sys
import json
from datetime import datetime
import time

class NurseHubAPITester:
    def __init__(self, base_url="https://nurse-collab.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.token = None
        self.user_data = None
        self.tests_run = 0
        self.tests_passed = 0
        self.created_posts = []
        self.created_courses = []

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        
        if self.token:
            test_headers['Authorization'] = f'Bearer {self.token}'
        
        if headers:
            test_headers.update(headers)

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers, timeout=30)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers, timeout=30)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=test_headers, timeout=30)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers, timeout=30)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    response_data = response.json()
                    if isinstance(response_data, dict) and len(str(response_data)) < 500:
                        print(f"   Response: {response_data}")
                    return True, response_data
                except:
                    return True, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_data = response.json()
                    print(f"   Error: {error_data}")
                except:
                    print(f"   Error: {response.text}")
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_register(self):
        """Test user registration"""
        timestamp = int(time.time())
        test_data = {
            "email": f"test_nurse_{timestamp}@example.com",
            "password": "TestPass123!",
            "full_name": "Test Nurse",
            "specialization": "ICU/Critical Care"
        }
        
        success, response = self.run_test(
            "User Registration",
            "POST",
            "auth/register",
            200,
            data=test_data
        )
        
        if success and 'access_token' in response:
            self.token = response['access_token']
            self.user_data = response['user']
            print(f"   Registered user: {self.user_data['full_name']}")
            return True
        return False

    def test_login(self):
        """Test user login with existing credentials"""
        if not self.user_data:
            print("❌ No user data available for login test")
            return False
            
        login_data = {
            "email": self.user_data['email'],
            "password": "TestPass123!"
        }
        
        success, response = self.run_test(
            "User Login",
            "POST",
            "auth/login",
            200,
            data=login_data
        )
        
        if success and 'access_token' in response:
            self.token = response['access_token']
            return True
        return False

    def test_dashboard_stats(self):
        """Test dashboard stats endpoint"""
        success, response = self.run_test(
            "Dashboard Stats",
            "GET",
            "dashboard/stats",
            200
        )
        return success

    def test_categories(self):
        """Test categories endpoint"""
        success, response = self.run_test(
            "Get Categories",
            "GET",
            "categories",
            200
        )
        return success

    def test_create_research_post(self):
        """Test creating a research post"""
        research_data = {
            "title": "Test Research: Evidence-Based Nursing Practices",
            "content": "This is a comprehensive research post about evidence-based nursing practices in ICU settings.",
            "abstract": "A study examining the effectiveness of evidence-based practices in critical care nursing.",
            "categories": ["Evidence-Based Practice", "Patient Safety"],
            "tags": ["ICU", "critical care", "evidence-based"],
            "google_scholar_link": "https://scholar.google.com/test-link"
        }
        
        success, response = self.run_test(
            "Create Research Post",
            "POST",
            "research",
            200,
            data=research_data
        )
        
        if success and 'id' in response:
            self.created_posts.append(('research', response['id']))
            print(f"   Created research post ID: {response['id']}")
            return response['id']
        return None

    def test_get_research_posts(self):
        """Test getting research posts"""
        success, response = self.run_test(
            "Get Research Posts",
            "GET",
            "research",
            200
        )
        return success

    def test_get_research_post_by_id(self, post_id):
        """Test getting a specific research post"""
        success, response = self.run_test(
            "Get Research Post by ID",
            "GET",
            f"research/{post_id}",
            200
        )
        return success

    def test_create_social_post(self):
        """Test creating a social post"""
        social_data = {
            "title": "New Nurse Seeking Advice",
            "content": "Hi everyone! I'm a new graduate nurse starting in the ICU next week. Any tips for success?",
            "categories": ["General Practice", "Nursing Education"]
        }
        
        success, response = self.run_test(
            "Create Social Post",
            "POST",
            "social",
            200,
            data=social_data
        )
        
        if success and 'id' in response:
            self.created_posts.append(('social', response['id']))
            print(f"   Created social post ID: {response['id']}")
            return response['id']
        return None

    def test_get_social_posts(self):
        """Test getting social posts"""
        success, response = self.run_test(
            "Get Social Posts",
            "GET",
            "social",
            200
        )
        return success

    def test_create_comment(self, post_id, post_type):
        """Test creating a comment"""
        comment_data = {
            "content": "Great post! Thanks for sharing this valuable information.",
            "post_id": post_id,
            "post_type": post_type
        }
        
        success, response = self.run_test(
            f"Create Comment on {post_type} post",
            "POST",
            "comments",
            200,
            data=comment_data
        )
        
        if success and 'id' in response:
            print(f"   Created comment ID: {response['id']}")
            return response['id']
        return None

    def test_get_comments(self, post_id, post_type):
        """Test getting comments for a post"""
        success, response = self.run_test(
            f"Get Comments for {post_type} post",
            "GET",
            f"comments/{post_id}?post_type={post_type}",
            200
        )
        return success

    def test_vote_on_post(self, post_id, post_type, vote_type="up"):
        """Test voting on a post"""
        vote_data = {
            "post_id": post_id,
            "post_type": post_type,
            "vote_type": vote_type
        }
        
        success, response = self.run_test(
            f"Vote {vote_type} on {post_type} post",
            "POST",
            "vote",
            200,
            data=vote_data
        )
        return success

    def test_create_course(self):
        """Test creating a course"""
        course_data = {
            "title": "Advanced ICU Nursing Techniques",
            "description": "Comprehensive course covering advanced techniques for ICU nursing including ventilator management and hemodynamic monitoring.",
            "instructor": "Dr. Sarah Johnson, RN, MSN",
            "duration": "8 weeks",
            "level": "Advanced",
            "categories": ["ICU/Critical Care", "Technology in Nursing"],
            "external_link": "https://example.com/course"
        }
        
        success, response = self.run_test(
            "Create Course",
            "POST",
            "courses",
            200,
            data=course_data
        )
        
        if success and 'id' in response:
            self.created_courses.append(response['id'])
            print(f"   Created course ID: {response['id']}")
            return response['id']
        return None

    def test_get_courses(self):
        """Test getting courses"""
        success, response = self.run_test(
            "Get Courses",
            "GET",
            "courses",
            200
        )
        return success

    def test_ai_chat(self):
        """Test AI chatbot functionality"""
        chat_data = {
            "message": "What are the best practices for preventing hospital-acquired infections in ICU patients?"
        }
        
        print(f"\n🤖 Testing AI Chat - This may take a few seconds...")
        success, response = self.run_test(
            "AI Chat with Gemini",
            "POST",
            "chat",
            200,
            data=chat_data
        )
        
        if success and 'response' in response:
            print(f"   AI Response length: {len(response['response'])} characters")
            if len(response['response']) > 50:
                print(f"   AI Response preview: {response['response'][:100]}...")
            return True
        return False

    def test_chat_history(self):
        """Test getting chat history"""
        success, response = self.run_test(
            "Get Chat History",
            "GET",
            "chat/history",
            200
        )
        return success

    def run_all_tests(self):
        """Run all API tests"""
        print("🚀 Starting NurseHub API Testing...")
        print(f"Testing against: {self.base_url}")
        
        # Authentication Tests
        print("\n" + "="*50)
        print("AUTHENTICATION TESTS")
        print("="*50)
        
        if not self.test_register():
            print("❌ Registration failed, stopping tests")
            return False
            
        if not self.test_login():
            print("❌ Login failed, stopping tests")
            return False

        # Basic Info Tests
        print("\n" + "="*50)
        print("BASIC INFO TESTS")
        print("="*50)
        
        self.test_dashboard_stats()
        self.test_categories()

        # Research Tests
        print("\n" + "="*50)
        print("RESEARCH COLLABORATION TESTS")
        print("="*50)
        
        research_post_id = self.test_create_research_post()
        self.test_get_research_posts()
        
        if research_post_id:
            self.test_get_research_post_by_id(research_post_id)
            comment_id = self.test_create_comment(research_post_id, "research")
            self.test_get_comments(research_post_id, "research")
            self.test_vote_on_post(research_post_id, "research", "up")

        # Social Tests
        print("\n" + "="*50)
        print("SOCIAL INTERACTION TESTS")
        print("="*50)
        
        social_post_id = self.test_create_social_post()
        self.test_get_social_posts()
        
        if social_post_id:
            self.test_create_comment(social_post_id, "social")
            self.test_get_comments(social_post_id, "social")
            self.test_vote_on_post(social_post_id, "social", "up")

        # Course Tests
        print("\n" + "="*50)
        print("COURSE MANAGEMENT TESTS")
        print("="*50)
        
        course_id = self.test_create_course()
        self.test_get_courses()

        # AI Chat Tests
        print("\n" + "="*50)
        print("AI CHATBOT TESTS")
        print("="*50)
        
        self.test_ai_chat()
        self.test_chat_history()

        # Print Results
        print("\n" + "="*50)
        print("TEST RESULTS SUMMARY")
        print("="*50)
        print(f"📊 Tests passed: {self.tests_passed}/{self.tests_run}")
        print(f"✅ Success rate: {(self.tests_passed/self.tests_run)*100:.1f}%")
        
        if self.created_posts:
            print(f"📝 Created posts: {len(self.created_posts)}")
        if self.created_courses:
            print(f"📚 Created courses: {len(self.created_courses)}")
            
        return self.tests_passed == self.tests_run

def main():
    tester = NurseHubAPITester()
    success = tester.run_all_tests()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())