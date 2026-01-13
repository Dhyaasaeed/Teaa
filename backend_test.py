#!/usr/bin/env python3
"""
Cloud Mining Backend API Test Suite
Tests the complete backend functionality including wallet endpoints and purchase flow
"""

import requests
import json
import base64
import time
from datetime import datetime
import sys

# Configuration
BASE_URL = "https://hashgrow.preview.emergentagent.com/api"
ADMIN_EMAIL = "teaa.saeed@gmail.com"
ADMIN_PASSWORD = "T1E2A3A4"

# Test data
TEST_USER_DATA = {
    "name": "Ahmed Hassan",
    "email": f"test_user_{int(time.time())}@example.com",
    "password": "TestPass123!",
    "recovery_question": "What is your favorite color?",
    "recovery_answer": "Blue"
}

# Sample base64 image for payment proof
SAMPLE_BASE64_IMAGE = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="

class CloudMiningTester:
    def __init__(self):
        self.session = requests.Session()
        self.user_token = None
        self.admin_token = None
        self.test_user_id = None
        self.test_plan_id = None
        self.test_purchase_id = None
        self.results = []
        
    def log_result(self, test_name, success, details, response_data=None):
        """Log test result"""
        result = {
            "test": test_name,
            "success": success,
            "details": details,
            "timestamp": datetime.now().isoformat(),
            "response_data": response_data
        }
        self.results.append(result)
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"{status} {test_name}: {details}")
        if response_data and not success:
            print(f"   Response: {json.dumps(response_data, indent=2)}")
        
    def make_request(self, method, endpoint, data=None, headers=None, token=None):
        """Make HTTP request with proper error handling"""
        url = f"{BASE_URL}{endpoint}"
        
        # Set up headers
        req_headers = {"Content-Type": "application/json"}
        if headers:
            req_headers.update(headers)
        if token:
            req_headers["Authorization"] = f"Bearer {token}"
            
        try:
            if method.upper() == "GET":
                response = self.session.get(url, headers=req_headers, timeout=30)
            elif method.upper() == "POST":
                response = self.session.post(url, json=data, headers=req_headers, timeout=30)
            elif method.upper() == "PUT":
                response = self.session.put(url, json=data, headers=req_headers, timeout=30)
            else:
                raise ValueError(f"Unsupported method: {method}")
                
            return response
        except requests.exceptions.RequestException as e:
            print(f"Request failed: {e}")
            return None
    
    def test_health_check(self):
        """Test API health endpoint"""
        response = self.make_request("GET", "/health")
        
        if response and response.status_code == 200:
            data = response.json()
            if data.get("status") == "healthy":
                self.log_result("Health Check", True, "API is healthy", data)
                return True
            else:
                self.log_result("Health Check", False, "API not healthy", data)
                return False
        else:
            self.log_result("Health Check", False, f"Failed to connect. Status: {response.status_code if response else 'No response'}")
            return False
    
    def test_user_registration(self):
        """Test user registration"""
        response = self.make_request("POST", "/auth/register", TEST_USER_DATA)
        
        if response and response.status_code == 200:
            data = response.json()
            if "token" in data and "user" in data:
                self.user_token = data["token"]
                self.test_user_id = data["user"]["id"]
                self.log_result("User Registration", True, f"User registered successfully. ID: {self.test_user_id}", data)
                return True
            else:
                self.log_result("User Registration", False, "Missing token or user in response", data)
                return False
        else:
            error_data = response.json() if response else None
            self.log_result("User Registration", False, f"Registration failed. Status: {response.status_code if response else 'No response'}", error_data)
            return False
    
    def test_user_login(self):
        """Test user login"""
        login_data = {
            "email": TEST_USER_DATA["email"],
            "password": TEST_USER_DATA["password"]
        }
        
        response = self.make_request("POST", "/auth/login", login_data)
        
        if response and response.status_code == 200:
            data = response.json()
            if "token" in data:
                self.user_token = data["token"]
                self.log_result("User Login", True, "User login successful", data)
                return True
            else:
                self.log_result("User Login", False, "Missing token in response", data)
                return False
        else:
            error_data = response.json() if response else None
            self.log_result("User Login", False, f"Login failed. Status: {response.status_code if response else 'No response'}", error_data)
            return False
    
    def test_admin_login(self):
        """Test admin login"""
        admin_data = {
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        }
        
        response = self.make_request("POST", "/auth/login", admin_data)
        
        if response and response.status_code == 200:
            data = response.json()
            if "token" in data and data.get("user", {}).get("role") == "admin":
                self.admin_token = data["token"]
                self.log_result("Admin Login", True, "Admin login successful", data)
                return True
            else:
                self.log_result("Admin Login", False, "Missing token or not admin role", data)
                return False
        else:
            error_data = response.json() if response else None
            self.log_result("Admin Login", False, f"Admin login failed. Status: {response.status_code if response else 'No response'}", error_data)
            return False
    
    def test_get_plans(self):
        """Test getting plans list"""
        response = self.make_request("GET", "/plans")
        
        if response and response.status_code == 200:
            data = response.json()
            if isinstance(data, list) and len(data) > 0:
                self.test_plan_id = data[0]["_id"]
                self.log_result("Get Plans", True, f"Retrieved {len(data)} plans. First plan ID: {self.test_plan_id}", {"plan_count": len(data), "first_plan": data[0]})
                return True
            else:
                self.log_result("Get Plans", False, "No plans returned or invalid format", data)
                return False
        else:
            error_data = response.json() if response else None
            self.log_result("Get Plans", False, f"Failed to get plans. Status: {response.status_code if response else 'No response'}", error_data)
            return False
    
    def test_create_purchase(self):
        """Test creating a purchase"""
        if not self.user_token or not self.test_plan_id:
            self.log_result("Create Purchase", False, "Missing user token or plan ID")
            return False
            
        purchase_data = {
            "plan_id": self.test_plan_id,
            "payment_proof": SAMPLE_BASE64_IMAGE
        }
        
        response = self.make_request("POST", "/purchases", purchase_data, token=self.user_token)
        
        if response and response.status_code == 200:
            data = response.json()
            if "purchase" in data and "_id" in data["purchase"]:
                self.test_purchase_id = data["purchase"]["_id"]
                self.log_result("Create Purchase", True, f"Purchase created successfully. ID: {self.test_purchase_id}", data)
                return True
            else:
                self.log_result("Create Purchase", False, "Missing purchase data in response", data)
                return False
        else:
            error_data = response.json() if response else None
            self.log_result("Create Purchase", False, f"Purchase creation failed. Status: {response.status_code if response else 'No response'}", error_data)
            return False
    
    def test_dashboard_stats(self):
        """Test GET /api/dashboard/stats - Issue 1"""
        if not self.user_token:
            self.log_result("Dashboard Stats", False, "Missing user token")
            return False
            
        response = self.make_request("GET", "/dashboard/stats", token=self.user_token)
        
        if response and response.status_code == 200:
            data = response.json()
            required_fields = ["balance", "total_earnings", "active_purchases", "total_purchases", "today_earnings", "referral_code"]
            missing_fields = [field for field in required_fields if field not in data]
            
            if not missing_fields:
                self.log_result("Dashboard Stats", True, "Dashboard stats returned successfully with all required fields", data)
                return True
            else:
                self.log_result("Dashboard Stats", False, f"Missing required fields: {missing_fields}", data)
                return False
        else:
            error_data = response.json() if response else None
            self.log_result("Dashboard Stats", False, f"Dashboard stats failed. Status: {response.status_code if response else 'No response'}", error_data)
            return False
    
    def test_my_earnings(self):
        """Test GET /api/earnings/my - Issue 1"""
        if not self.user_token:
            self.log_result("My Earnings", False, "Missing user token")
            return False
            
        response = self.make_request("GET", "/earnings/my", token=self.user_token)
        
        if response and response.status_code == 200:
            data = response.json()
            if isinstance(data, list):
                self.log_result("My Earnings", True, f"Earnings returned successfully. Count: {len(data)}", {"earnings_count": len(data), "sample": data[:2] if data else []})
                return True
            else:
                self.log_result("My Earnings", False, "Earnings not returned as array", data)
                return False
        else:
            error_data = response.json() if response else None
            self.log_result("My Earnings", False, f"My earnings failed. Status: {response.status_code if response else 'No response'}", error_data)
            return False
    
    def test_my_withdrawals(self):
        """Test GET /api/withdrawals/my - Issue 1"""
        if not self.user_token:
            self.log_result("My Withdrawals", False, "Missing user token")
            return False
            
        response = self.make_request("GET", "/withdrawals/my", token=self.user_token)
        
        if response and response.status_code == 200:
            data = response.json()
            if isinstance(data, list):
                self.log_result("My Withdrawals", True, f"Withdrawals returned successfully. Count: {len(data)}", {"withdrawals_count": len(data), "sample": data[:2] if data else []})
                return True
            else:
                self.log_result("My Withdrawals", False, "Withdrawals not returned as array", data)
                return False
        else:
            error_data = response.json() if response else None
            self.log_result("My Withdrawals", False, f"My withdrawals failed. Status: {response.status_code if response else 'No response'}", error_data)
            return False
    
    def test_my_purchases(self):
        """Test getting user's purchases"""
        if not self.user_token:
            self.log_result("My Purchases", False, "Missing user token")
            return False
            
        response = self.make_request("GET", "/purchases/my", token=self.user_token)
        
        if response and response.status_code == 200:
            data = response.json()
            if isinstance(data, list):
                purchase_found = any(p.get("_id") == self.test_purchase_id for p in data)
                if purchase_found:
                    self.log_result("My Purchases", True, f"Purchases returned successfully. Found test purchase. Count: {len(data)}", {"purchases_count": len(data)})
                    return True
                else:
                    self.log_result("My Purchases", False, f"Test purchase not found in user purchases. Count: {len(data)}", data)
                    return False
            else:
                self.log_result("My Purchases", False, "Purchases not returned as array", data)
                return False
        else:
            error_data = response.json() if response else None
            self.log_result("My Purchases", False, f"My purchases failed. Status: {response.status_code if response else 'No response'}", error_data)
            return False
    
    def test_pending_purchases_admin(self):
        """Test getting pending purchases as admin"""
        if not self.admin_token:
            self.log_result("Pending Purchases (Admin)", False, "Missing admin token")
            return False
            
        response = self.make_request("GET", "/purchases/pending", token=self.admin_token)
        
        if response and response.status_code == 200:
            data = response.json()
            if isinstance(data, list):
                purchase_found = any(p.get("_id") == self.test_purchase_id for p in data)
                if purchase_found:
                    self.log_result("Pending Purchases (Admin)", True, f"Pending purchases returned successfully. Found test purchase. Count: {len(data)}", {"pending_count": len(data)})
                    return True
                else:
                    self.log_result("Pending Purchases (Admin)", False, f"Test purchase not found in pending purchases. Count: {len(data)}", data)
                    return False
            else:
                self.log_result("Pending Purchases (Admin)", False, "Pending purchases not returned as array", data)
                return False
        else:
            error_data = response.json() if response else None
            self.log_result("Pending Purchases (Admin)", False, f"Pending purchases failed. Status: {response.status_code if response else 'No response'}", error_data)
            return False
    
    def test_approve_purchase(self):
        """Test approving a purchase as admin"""
        if not self.admin_token or not self.test_purchase_id:
            self.log_result("Approve Purchase", False, "Missing admin token or purchase ID")
            return False
            
        approve_data = {
            "purchase_id": self.test_purchase_id,
            "device_id": f"DEVICE_{int(time.time())}"
        }
        
        response = self.make_request("POST", "/purchases/approve", approve_data, token=self.admin_token)
        
        if response and response.status_code == 200:
            data = response.json()
            self.log_result("Approve Purchase", True, "Purchase approved successfully", data)
            return True
        else:
            error_data = response.json() if response else None
            self.log_result("Approve Purchase", False, f"Purchase approval failed. Status: {response.status_code if response else 'No response'}", error_data)
            return False
    
    def test_admin_dashboard_stats(self):
        """Test admin dashboard stats"""
        if not self.admin_token:
            self.log_result("Admin Dashboard Stats", False, "Missing admin token")
            return False
            
        response = self.make_request("GET", "/dashboard/stats", token=self.admin_token)
        
        if response and response.status_code == 200:
            data = response.json()
            admin_fields = ["total_users", "total_purchases", "active_purchases", "pending_purchases", "pending_withdrawals", "total_revenue"]
            missing_fields = [field for field in admin_fields if field not in data]
            
            if not missing_fields:
                self.log_result("Admin Dashboard Stats", True, "Admin dashboard stats returned successfully", data)
                return True
            else:
                self.log_result("Admin Dashboard Stats", False, f"Missing admin fields: {missing_fields}", data)
                return False
        else:
            error_data = response.json() if response else None
            self.log_result("Admin Dashboard Stats", False, f"Admin dashboard stats failed. Status: {response.status_code if response else 'No response'}", error_data)
            return False
    
    def run_all_tests(self):
        """Run all tests in sequence"""
        print("🚀 Starting Cloud Mining Backend API Tests")
        print("=" * 60)
        
        # Basic connectivity
        if not self.test_health_check():
            print("❌ Health check failed. Stopping tests.")
            return False
        
        # Authentication tests
        self.test_user_registration()
        self.test_user_login()
        self.test_admin_login()
        
        # Core functionality tests
        self.test_get_plans()
        self.test_create_purchase()
        
        # Issue 1: Wallet Screen Error tests
        print("\n🔍 Testing Issue 1: Wallet Screen Endpoints")
        self.test_dashboard_stats()
        self.test_my_earnings()
        self.test_my_withdrawals()
        
        # Issue 2: Purchase Flow tests
        print("\n🔍 Testing Issue 2: Purchase Flow")
        self.test_my_purchases()
        self.test_pending_purchases_admin()
        self.test_approve_purchase()
        
        # Admin functionality
        print("\n👑 Testing Admin Functionality")
        self.test_admin_dashboard_stats()
        
        # Final wallet test after purchase approval
        print("\n🔄 Re-testing Wallet Endpoints After Purchase Approval")
        self.test_dashboard_stats()
        
        return True
    
    def print_summary(self):
        """Print test summary"""
        print("\n" + "=" * 60)
        print("📊 TEST SUMMARY")
        print("=" * 60)
        
        passed = sum(1 for r in self.results if r["success"])
        failed = sum(1 for r in self.results if not r["success"])
        total = len(self.results)
        
        print(f"Total Tests: {total}")
        print(f"Passed: {passed} ✅")
        print(f"Failed: {failed} ❌")
        print(f"Success Rate: {(passed/total*100):.1f}%")
        
        if failed > 0:
            print("\n❌ FAILED TESTS:")
            for result in self.results:
                if not result["success"]:
                    print(f"  - {result['test']}: {result['details']}")
        
        print("\n🔍 CRITICAL ISSUES ANALYSIS:")
        
        # Issue 1 analysis
        wallet_tests = ["Dashboard Stats", "My Earnings", "My Withdrawals"]
        wallet_results = [r for r in self.results if r["test"] in wallet_tests]
        wallet_passed = sum(1 for r in wallet_results if r["success"])
        
        if wallet_passed == len(wallet_tests):
            print("✅ Issue 1 (Wallet Screen): All wallet endpoints working correctly")
        else:
            print("❌ Issue 1 (Wallet Screen): Some wallet endpoints failing")
        
        # Issue 2 analysis
        purchase_tests = ["Create Purchase", "My Purchases"]
        purchase_results = [r for r in self.results if r["test"] in purchase_tests]
        purchase_passed = sum(1 for r in purchase_results if r["success"])
        
        if purchase_passed == len(purchase_tests):
            print("✅ Issue 2 (Purchase Flow): Purchase flow working correctly")
        else:
            print("❌ Issue 2 (Purchase Flow): Purchase flow has issues")

def main():
    """Main test execution"""
    tester = CloudMiningTester()
    
    try:
        tester.run_all_tests()
        tester.print_summary()
        
        # Return appropriate exit code
        failed_tests = sum(1 for r in tester.results if not r["success"])
        return 0 if failed_tests == 0 else 1
        
    except KeyboardInterrupt:
        print("\n⚠️ Tests interrupted by user")
        return 1
    except Exception as e:
        print(f"\n💥 Unexpected error: {e}")
        return 1

if __name__ == "__main__":
    exit_code = main()
    sys.exit(exit_code)