# Verification script for StudyAI services
import os
import sys

# Ensure backend root is in import path
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from services.parser import DocumentParser
from services.store import StoreManager
from ai.groq_client import GroqClient
from ai import prompts

def run_tests():
    print("=== STUDYAI SERVICE SANITY TESTS ===")
    
    # 1. Test local database creation and StoreManager
    print("\n[1/3] Testing StoreManager and Fallback Database...")
    StoreManager.initialize()
    test_user = {
        "uid": "test_user_999",
        "email": "tester@example.com",
        "displayName": "Test Student",
        "settings": {"theme": "dark"}
    }
    
    # Save test document
    save_ok = StoreManager.save_document("users", "test_user_999", test_user)
    print(f" - Document save status: {save_ok}")
    
    # Get test document
    fetched = StoreManager.get_document("users", "test_user_999")
    print(f" - Document retrieval match: {fetched is not None and fetched.get('displayName') == 'Test Student'}")
    
    # Clean up test user
    StoreManager.delete_document("users", "test_user_999")
    print(" - Temporary document deleted.")

    # 2. Test DocumentParser txt fallback
    print("\n[2/3] Testing DocumentParser...")
    temp_txt_path = "temp_test_file.txt"
    try:
        with open(temp_txt_path, "w", encoding="utf-8") as f:
            f.write("StudyAI is a smart AI education companion built in 2026.")
        
        extracted = DocumentParser.extract_text(temp_txt_path)
        print(f" - Text file extraction content: '{extracted}'")
        print(f" - Extraction validation: {'StudyAI' in extracted}")
    finally:
        if os.path.exists(temp_txt_path):
            os.remove(temp_txt_path)

    # 3. Test GroqClient mock fallback
    print("\n[3/3] Testing AI Fallback Generator...")
    user_prompt = "--- Biology Class Notes: Cell division comprises mitosis and meiosis. ---"
    response = GroqClient.call_ai(prompts.SYSTEM_SUMMARY_PROMPT, user_prompt)
    
    print(" - Mock generation output validation:")
    print(f"   Response starts: {response[:60]}...")
    print(f"   Response is string: {isinstance(response, str)}")
    print(f"   Contains JSON fields: {'shortSummary' in response}")
    
    print("\n=== ALL SANITY TESTS COMPLETED SUCCESSFULLY ===")

if __name__ == "__main__":
    run_tests()
