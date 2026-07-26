from flask import Blueprint, request, jsonify
import uuid
import datetime
import logging
from backend.services.store import StoreManager

logger = logging.getLogger(__name__)
auth_bp = Blueprint('auth', __name__)

@auth_bp.route('/login', methods=['POST'])
def login():
    """
    Handle user login. Registers/updates the user profile in Firestore or local storage.
    Expects UID, Email, and Name.
    """
    data = request.json or {}
    uid = data.get('uid')
    email = data.get('email')
    display_name = data.get('displayName', 'Student')

    if not uid or not email:
        return jsonify({"error": "Missing uid or email in request"}), 400

    # Retrieve existing user or create a new one
    user_profile = StoreManager.get_document("users", uid)
    
    if not user_profile:
        user_profile = {
            "uid": uid,
            "email": email,
            "displayName": display_name,
            "createdAt": datetime.datetime.utcnow().isoformat() + "Z",
            "settings": {
                "theme": "dark",
                "weeklyGoalMinutes": 180
            }
        }
        StoreManager.save_document("users", uid, user_profile)
        logger.info(f"Created new user profile: {email} (UID: {uid})")
    else:
        # Update display name or last login if needed
        user_profile["displayName"] = display_name
        StoreManager.save_document("users", uid, user_profile)
        logger.info(f"User logged in: {email} (UID: {uid})")

    return jsonify({
        "success": True,
        "user": user_profile
    }), 200

@auth_bp.route('/profile', methods=['GET', 'POST'])
def profile():
    """
    Get or update user settings/profile.
    """
    uid = request.headers.get("Authorization") or request.args.get("userId")
    if not uid:
        return jsonify({"error": "Missing authorization token or userId"}), 401
    
    # Strip Bearer if present
    if uid.startswith("Bearer "):
        uid = uid[7:]

    if request.method == 'GET':
        user_profile = StoreManager.get_document("users", uid)
        if not user_profile:
            return jsonify({"error": "User not found"}), 404
        return jsonify(user_profile), 200
        
    elif request.method == 'POST':
        data = request.json or {}
        user_profile = StoreManager.get_document("users", uid)
        if not user_profile:
            return jsonify({"error": "User not found"}), 404
            
        # Update profile options
        if "displayName" in data:
            user_profile["displayName"] = data["displayName"]
        if "settings" in data:
            user_profile["settings"] = {**user_profile.get("settings", {}), **data["settings"]}
            
        StoreManager.save_document("users", uid, user_profile)
        return jsonify({"success": True, "user": user_profile}), 200
