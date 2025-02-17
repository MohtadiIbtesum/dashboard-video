import React, { useState, useEffect } from 'react';
import { getStorage, ref, uploadBytesResumable, getDownloadURL, deleteObject, listAll } from "firebase/storage";
import { initializeApp } from "firebase/app";
import firebaseConfig from './firebase';
// Your Firebase configuration


// Initialize Firebase
const app = initializeApp(firebaseConfig);
const storage = getStorage(app);

function VideoComponent() {
  const [video, setVideo] = useState(null);
  const [progress, setProgress] = useState(0);
  const [videos, setVideos] = useState([]);

  const handleVideoChange = (e) => {
    setVideo(e.target.files[0]);
  };

  const handleUpload = async () => {
    if (!video) return;

    const storageRef = ref(storage, `videos/${video.name}`);
    const uploadTask = uploadBytesResumable(storageRef, video);

    uploadTask.on('state_changed',
      (snapshot) => {
        const progressPercent = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
        setProgress(progressPercent);
      },
      (error) => {
        console.error("Error uploading video:", error);
      },
      () => {
        getDownloadURL(uploadTask.snapshot.ref).then((downloadURL) => {
          console.log('File available at', downloadURL);
          setVideos([...videos, downloadURL]); // Add immediately to the videos state
          setVideo(null);
          setProgress(0);

          // If you still need to save to your backend:
          // fetch('/api/saveVideoURL', { ... }); // Your API call
        });
      }
    );
  };

  const handleDelete = async (url) => {
    try {
      const storageRef = ref(storage, url);
      await deleteObject(storageRef);

      // If you're using a backend, delete from there too:
      // await fetch('/api/deleteVideoURL', { ... }); // Your API call

      setVideos(videos.filter((v) => v !== url));
      console.log("Video deleted successfully");
    } catch (error) {
      console.error("Error deleting video:", error);
    }
  };

  useEffect(() => {
    const fetchVideos = async () => {
      try {
        const storageRef = ref(storage, 'videos');
        const res = await listAll(storageRef);

        const promises = res.items.map(async (itemRef) => {
          return await getDownloadURL(itemRef);
        });

        const urls = await Promise.all(promises);
        setVideos(urls);

        // Or, if using API:
        // const response = await fetch('/api/getVideos');
        // const data = await response.json();
        // setVideos(data.videoUrls || []);

      } catch (error) {
        console.error("Error fetching videos:", error);
      }
    };

    fetchVideos();
  }, []);

  return (
    <div>
      <input type="file" accept="video/*" onChange={handleVideoChange} />
      <button onClick={handleUpload} disabled={!video}>Upload Video</button>
      {progress > 0 && <p>Upload Progress: {progress.toFixed(2)}%</p>}

      <h2>All Videos:</h2>
      {videos.map((url, index) => (
        <div key={index}>
          <video src={url} controls width="400" />
          <button onClick={() => handleDelete(url)}>Delete</button>
        </div>
      ))}
    </div>
  );
}

export default VideoComponent;