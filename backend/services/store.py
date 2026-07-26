import os
import json
import logging
from typing import Dict, Any, List, Optional
from backend.config import Config

logger = logging.getLogger(__name__)

# Try to import firebase_admin, if not installed, we fallback smoothly
try:
    import firebase_admin
    from firebase_admin import credentials, firestore, storage
    FIREBASE_AVAILABLE = True
except ImportError:
    FIREBASE_AVAILABLE = False

class StoreManager:
    _firebase_app = None
    _db = None
    _bucket = None

    @classmethod
    def initialize(cls):
        """
        Initialize database connections. Autodetects if Firebase should be used.
        """
        if Config.USE_LOCAL_FALLBACK:
            logger.info("Firebase: Using LOCAL JSON Fallback mode per configuration.")
            cls._init_local_store()
            return

        if not FIREBASE_AVAILABLE:
            logger.warning("Firebase SDK not installed. Falling back to local database storage.")
            Config.USE_LOCAL_FALLBACK = True
            cls._init_local_store()
            return

        # Attempt to init Firebase Admin SDK
        cred_path = Config.FIREBASE_CREDENTIALS_PATH
        if not cred_path or not os.path.exists(cred_path):
            logger.warning("Firebase credentials file path not set or invalid. Falling back to local storage.")
            Config.USE_LOCAL_FALLBACK = True
            cls._init_local_store()
            return

        try:
            cred = credentials.Certificate(cred_path)
            cls._firebase_app = firebase_admin.initialize_app(cred, {
                'storageBucket': Config.FIREBASE_STORAGE_BUCKET
            })
            cls._db = firestore.client()
            if Config.FIREBASE_STORAGE_BUCKET:
                cls._bucket = storage.bucket()
            logger.info("Firebase Admin SDK initialized successfully.")
        except Exception as e:
            logger.error(f"Error initializing Firebase SDK: {str(e)}. Falling back to local storage.")
            Config.USE_LOCAL_FALLBACK = True
            cls._init_local_store()

    @classmethod
    def _init_local_store(cls):
        """
        Create local JSON file database if not exists.
        """
        if not os.path.exists(Config.DATA_STORE_PATH):
            default_data = {
                "users": {},
                "materials": {},
                "summaries": {},
                "flashcards": {},
                "quizzes": {},
                "quizResults": {},
                "schedules": {}
            }
            try:
                with open(Config.DATA_STORE_PATH, 'w') as f:
                    json.dump(default_data, f, indent=2)
                logger.info(f"Initialized local storage file at {Config.DATA_STORE_PATH}")
            except Exception as e:
                logger.error(f"Could not initialize local JSON file: {e}")

    @classmethod
    def _read_local_data(cls) -> Dict[str, Any]:
        cls._init_local_store()
        try:
            with open(Config.DATA_STORE_PATH, 'r') as f:
                return json.load(f)
        except Exception as e:
            logger.error(f"Error reading local data store: {e}")
            return {}

    @classmethod
    def _write_local_data(cls, data: Dict[str, Any]):
        try:
            with open(Config.DATA_STORE_PATH, 'w') as f:
                json.dump(data, f, indent=2)
        except Exception as e:
            logger.error(f"Error writing to local data store: {e}")

    @classmethod
    def save_document(cls, collection: str, doc_id: str, data: Dict[str, Any]) -> bool:
        """
        Save document to Firestore or local store.
        """
        if Config.USE_LOCAL_FALLBACK:
            store_data = cls._read_local_data()
            if collection not in store_data:
                store_data[collection] = {}
            store_data[collection][doc_id] = data
            cls._write_local_data(store_data)
            return True
        else:
            try:
                cls._db.collection(collection).document(doc_id).set(data)
                return True
            except Exception as e:
                logger.error(f"Firestore save error: {e}. Attempting local save as fallback.")
                # emergency fallback
                store_data = cls._read_local_data()
                if collection not in store_data:
                    store_data[collection] = {}
                store_data[collection][doc_id] = data
                cls._write_local_data(store_data)
                return True

    @classmethod
    def get_document(cls, collection: str, doc_id: str) -> Optional[Dict[str, Any]]:
        """
        Retrieve document from Firestore or local store.
        """
        if Config.USE_LOCAL_FALLBACK:
            store_data = cls._read_local_data()
            return store_data.get(collection, {}).get(doc_id)
        else:
            try:
                doc_ref = cls._db.collection(collection).document(doc_id).get()
                if doc_ref.exists:
                    return doc_ref.to_dict()
                return None
            except Exception as e:
                logger.error(f"Firestore get error: {e}")
                # Try fallback
                store_data = cls._read_local_data()
                return store_data.get(collection, {}).get(doc_id)

    @classmethod
    def query_documents(cls, collection: str, filters: List[tuple] = None) -> List[Dict[str, Any]]:
        """
        Query documents in a collection.
        Filters are a list of tuples: (field, operator, value) e.g. [('userId', '==', '123')]
        Only '==' operator is supported in local fallback.
        """
        if Config.USE_LOCAL_FALLBACK:
            store_data = cls._read_local_data()
            collection_data = store_data.get(collection, {})
            results = list(collection_data.values())
            
            if filters:
                for field, op, value in filters:
                    if op == '==':
                        results = [doc for doc in results if doc.get(field) == value]
                    elif op == 'in':
                        results = [doc for doc in results if doc.get(field) in value]
                    # We can add more ops if needed, but '==' is sufficient for our app
            return results
        else:
            try:
                query_ref = cls._db.collection(collection)
                if filters:
                    for field, op, value in filters:
                        if op == '==':
                            query_ref = query_ref.where(field, '==', value)
                        elif op == 'in':
                            query_ref = query_ref.where(field, 'in', value)
                docs = query_ref.stream()
                return [doc.to_dict() for doc in docs]
            except Exception as e:
                logger.error(f"Firestore query error: {e}")
                # Try local fallback query
                store_data = cls._read_local_data()
                collection_data = store_data.get(collection, {})
                results = list(collection_data.values())
                if filters:
                    for field, op, value in filters:
                        if op == '==':
                            results = [doc for doc in results if doc.get(field) == value]
                return results

    @classmethod
    def delete_document(cls, collection: str, doc_id: str) -> bool:
        if Config.USE_LOCAL_FALLBACK:
            store_data = cls._read_local_data()
            if collection in store_data and doc_id in store_data[collection]:
                del store_data[collection][doc_id]
                cls._write_local_data(store_data)
                return True
            return False
        else:
            try:
                cls._db.collection(collection).document(doc_id).delete()
                return True
            except Exception as e:
                logger.error(f"Firestore delete error: {e}")
                return False

    @classmethod
    def upload_file(cls, local_path: str, destination_name: str) -> str:
        """
        Upload file to Firebase Storage or save to a local upload path.
        Returns the download URL (or mock local URL).
        """
        if Config.USE_LOCAL_FALLBACK or not cls._bucket:
            # Save or reference file locally
            filename = os.path.basename(local_path)
            local_dest = os.path.join(Config.UPLOAD_FOLDER, filename)
            # If they are different paths, copy it
            if local_path != local_dest:
                import shutil
                try:
                    shutil.copy2(local_path, local_dest)
                except Exception as e:
                    logger.error(f"Local file save error: {e}")
            
            # Return relative file endpoint url
            return f"/api/uploads/{filename}"
        else:
            try:
                blob = cls._bucket.blob(destination_name)
                blob.upload_from_filename(local_path)
                # Make public or generate signed url. For simplicity, make it public
                blob.make_public()
                return blob.public_url
            except Exception as e:
                logger.error(f"Firebase Storage upload error: {e}. Saving locally.")
                filename = os.path.basename(local_path)
                return f"/api/uploads/{filename}"

# Initialize immediately upon load
StoreManager.initialize()
