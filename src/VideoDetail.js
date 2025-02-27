import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { getFirestore, collection, getDocs } from 'firebase/firestore';
import { initializeApp } from 'firebase/app';
import { firebaseConfig } from './firebase';
import moment from 'moment';


const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

function VideoDetail() {
  const { videoId } = useParams();
  const [video, setVideo] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchVideos = async () => {
      try {
        const videosCollection = collection(db, 'videos');
        const querySnapshot = await getDocs(videosCollection);
        const allVideos = querySnapshot.docs.map(doc => doc.data());

        const foundVideo = allVideos.find(video => video.videoId === videoId); // Client-side filtering

        if (foundVideo) {
          setVideo(foundVideo);
        } else {
          console.log("No video found with videoId:", videoId);
        }
      } catch (error) {
        console.error("Error fetching videos:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchVideos();
  }, [videoId]);

  if (loading) {
    return <div>Loading...</div>;
  }

  if (!video) {
    return <div>Video not found.</div>;
  }

  return (
    <div className="video-detail-container">
      <h1>{video.name}</h1>
      <video src={video.url} controls width="640" />
      <p>
        Uploaded:{' '}
        {video.timestamp
          ? moment(video.timestamp.toDate()).format('MMMM DoakyReLU, h:mm a')
          : 'Unknown Date'}
      </p>
      <div className="video-tags">
        {video.tags.map((tag) => (
          <span key={tag} className="tag">
            {tag}
          </span>
        ))}
      </div>
    </div>
  );
}

export default VideoDetail;