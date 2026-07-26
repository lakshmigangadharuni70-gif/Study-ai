import os
import logging
from flask import Flask, jsonify, send_from_directory
from flask_cors import CORS
from backend.config import Config
from backend.services.store import StoreManager
from backend.routes.auth import auth_bp
from backend.routes.study import study_bp
from backend.routes.dashboard import dashboard_bp

# Set up logging configuration
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s [%(levelname)s] %(name)s: %(message)s',
    handlers=[
        logging.StreamHandler()
    ]
)
logger = logging.getLogger(__name__)

def create_app():
    app = Flask(__name__)
    
    # Configure CORS - allow React frontend on Port 3000
    CORS(app, resources={r"/api/*": {"origins": "*"}})
    
    # Load configuration
    app.config.from_object(Config)

    # Initialize Storage database connections
    StoreManager.initialize()

    # Register blueprints
    app.register_blueprint(auth_bp, url_prefix='/api/auth')
    app.register_blueprint(study_bp, url_prefix='/api')
    app.register_blueprint(dashboard_bp, url_prefix='/api')

    # Static endpoint to serve local uploads when local fallback is enabled
    @app.route('/api/uploads/<path:filename>')
    def serve_uploads(filename):
        return send_from_directory(Config.UPLOAD_FOLDER, filename)

    # Global status check route
    @app.route('/api/health', methods=['GET'])
    def health_check():
        return jsonify({
            "status": "healthy",
            "firebaseFallback": Config.USE_LOCAL_FALLBACK,
            "groqEnabled": bool(Config.GROQ_API_KEY)
        }), 200

    # Custom 404 handler
    @app.errorhandler(404)
    def not_found_error(error):
        return jsonify({"error": "Resource not found"}), 404

    # Custom 500 handler
    @app.errorhandler(500)
    def internal_error(error):
        logger.error(f"Internal server error: {str(error)}")
        return jsonify({"error": "Internal server error occurred"}), 500

    return app

if __name__ == '__main__':
    app = create_app()
    port = int(os.environ.get("PORT", 5000))
    logger.info(f"Starting StudyAI Flask Backend on port {port}...")
    app.run(host='0.0.0.0', port=port, debug=Config.DEBUG)
