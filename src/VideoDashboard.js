import React, { useState, useEffect } from 'react';
import { getStorage, ref, uploadBytesResumable, getDownloadURL, deleteObject, listAll, getMetadata } from "firebase/storage";
import { initializeApp } from "firebase/app";
import { getFirestore, collection, addDoc, getDocs, serverTimestamp } from "firebase/firestore";
import { getAuth, signInWithPopup, GoogleAuthProvider, onAuthStateChanged, signOut } from "firebase/auth";
import { v4 as uuidv4 } from 'uuid';
import moment from 'moment';
import { useNavigate,Link } from 'react-router-dom';
import './VideoDashboard.css';
import { firebaseConfig, ALLOWED_UID } from './firebase';

const app = initializeApp(firebaseConfig);
const storage = getStorage(app);
const db = getFirestore(app);
const auth = getAuth(app);



function VideoDashboard() {
  const [user, setUser] = useState(null);
  const [video, setVideo] = useState(null);
  const [progress, setProgress] = useState(0);
  const [videos, setVideos] = useState([]);
  const [selectedTags, setSelectedTags] = useState([]);
  const [allTags, setAllTags] = useState(new Set());
  const [uploadTags, setUploadTags] = useState([]);
  const [tagInput, setTagInput] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user && user.uid === ALLOWED_UID) {
        setUser(user);
      } else {
        setUser(null);
        if (user) {
          signOut(auth);
          alert("You are not authorized to access this site.");
        }
        navigate('/');
      }
    });

    return () => unsubscribe();
  }, [navigate]);

  const handleSignIn = () => {
    const provider = new GoogleAuthProvider();
    signInWithPopup(auth, provider)
      .then((result) => {
        const user = result.user;
        if (user.uid === ALLOWED_UID) {
          setUser(user);
        } else {
          signOut(auth);
          alert("You are not authorized to access this site.");
          navigate('/');
        }
      })
      .catch((error) => {
        console.error("Sign-in error:", error);
      });
  };

  const handleSignOut = () => {
    signOut(auth)
      .then(() => {
        setUser(null);
        navigate('/');
      })
      .catch((error) => {
        console.error("Sign-out error:", error);
      });
  };

  const handleUpload = async () => {
    if (!video || !user) return;

    const metadata = {
      customMetadata: {
        tags: uploadTags
      }
    };

    const videoId = uuidv4();
    const storageRef = ref(storage, `videos/${videoId}`);
    const uploadTask = uploadBytesResumable(storageRef, video, metadata);

    uploadTask.on(
      'state_changed',
      (snapshot) => {
        const progressPercent = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
        setProgress(progressPercent);
      },
      (error) => {
        console.error("Error uploading video:", error);
      },
      async () => {
        try {
          const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);

          await addDoc(collection(db, 'videos'), {
            url: downloadURL,
            name: video.name,
            videoId: videoId,
            timestamp: serverTimestamp(),
            tags: uploadTags
          });

          setVideos([
            ...videos,
            {
              url: downloadURL,
              name: video.name,
              videoId: videoId,
              timestamp: serverTimestamp(),
              tags: uploadTags,
            },
          ]);

          setVideo(null);
          setProgress(0);
          setUploadTags([]);
          uploadTags.forEach((tag) => allTags.add(tag));
          setAllTags(new Set(allTags));
        } catch (firestoreError) {
          console.error("Error adding to Firestore:", firestoreError);
        }
      }
    );
  };

  const handleDelete = async (videoData) => {
    try {
      const storageRef = ref(storage, `videos/${videoData.videoId}`);
      await deleteObject(storageRef);

      setVideos(videos.filter((v) => v.videoId !== videoData.videoId));
    } catch (error) {
      console.error("Error deleting video:", error);
    }
  };

  useEffect(() => {
    const fetchVideos = async () => {
      try {
        const videosCollection = collection(db, 'videos');
        const videosSnapshot = await getDocs(videosCollection);
        const firestoreVideos = videosSnapshot.docs.map(doc => doc.data());

        setVideos(firestoreVideos);
      } catch (error) {
        console.error("Error fetching videos:", error);
      }
    };

    fetchVideos();
  }, []);

  const filteredVideos = selectedTags.length === 0
    ? videos
    : videos.filter((video) => video.tags.some((tag) => selectedTags.includes(tag)));

  const handleTagChange = (e) => setTagInput(e.target.value);

  const handleAddTag = () => {
    if (tagInput.trim() !== "") {
      setUploadTags([...uploadTags, tagInput.trim()]);
      setTagInput("");
    }
  };

  const handleRemoveTag = (tagToRemove) => {
    setUploadTags(uploadTags.filter(tag => tag !== tagToRemove));
  };

  return (
    <div className="dashboard-container">
      {user ? (
        <div className="dashboard-content">
          <p className="welcome-message">Welcome, {user.displayName}!</p>
          <button className="sign-out-button" onClick={handleSignOut}>Sign Out</button>
  
          <input type="file" accept="video/*" onChange={(e) => setVideo(e.target.files[0])} />
          <button onClick={handleUpload} disabled={!video}>Upload Video</button>
          {progress > 0 && <p>Upload Progress: {progress.toFixed(2)}%</p>}
  
          <input type="text" value={tagInput} onChange={handleTagChange} placeholder="Enter tags" />
          <button onClick={handleAddTag}>Add Tag</button>
          <div className="selected-tags">
            {uploadTags.map((tag) => (
              <span key={tag} className="tag">
                {tag}
                <button onClick={() => handleRemoveTag(tag)}>x</button>
              </span>
            ))}
          </div>
  
          <h2 className="filter-title">Filter by Tags:</h2>
          <div className="tag-filter">
            {[...allTags].map((tag) => (
              <label key={tag} className="tag-label">
                <input type="checkbox" checked={selectedTags.includes(tag)} onChange={(e) => e.target.checked ? setSelectedTags([...selectedTags, tag]) : setSelectedTags(selectedTags.filter((t) => t !== tag))} />
                {tag}
              </label>
            ))}
          </div>
  
          <h2 className="video-title">All Videos:</h2>
          <div className="video-grid">
            {filteredVideos.map((videoData) => (
              <div key={videoData.videoId} className="video-card">
                <video src={videoData.url} controls width="300" />
                <p className="video-name">{videoData.name}</p>
                <p className="video-date">
                  Uploaded:{' '}
                  {videoData.timestamp
                    ? moment(videoData.timestamp.toDate()).format('MMMM Do YYYY, h:mm a') // Corrected format
                    : 'Unknown Date'}
                </p>
                <div className="video-tags">{videoData.tags.map(tag => <span key={tag} className="tag">{tag}</span>)}</div>
                <button className="delete-button" onClick={() => handleDelete(videoData)}>Delete</button>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="sign-in-section">
          <p className="sign-in-message">Please sign in as admin.</p>
          <button className="sign-in-button" onClick={handleSignIn}>Sign In with Google</button>
        </div>
      )}
      
    </div>
  );
}

export default VideoDashboard;