import { useParams, Link, useNavigate } from 'react-router-dom';
import './post-details.css';
import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import AddComment from '../../components/comments/AddComment';
import CommentList from '../../components/comments/CommentList';
import swal from 'sweetalert';
import UpdatePostModal from './UpdatePostModal';
import { useDispatch, useSelector } from 'react-redux';
import { fetchSinglePost, toggleLikePost, updatePostImage, deletePost } from '../../redux/apiCalls/postApiCall';
import { ALLOWED_MEDIA_ACCEPT, ALLOWED_MEDIA_TYPES, MAX_MEDIA_BYTES, MAX_MEDIA_FILES, getPostMedia, isVideoItem } from '../../utils/postMedia';

const PostDetails = () => {
  const dispatch = useDispatch();
  const { post } = useSelector((state) => state.post);
  const { user } = useSelector((state) => state.auth);
  const { id } = useParams();
  const navigate = useNavigate();

  const [files, setFiles] = useState([]);
  const [localPreviews, setLocalPreviews] = useState([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [updatePost, setUpdatePost] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
    dispatch(fetchSinglePost(id));
    setActiveIndex(0);
    setFiles([]);
  }, [id, dispatch]);

  useEffect(() => {
    const next = files.map((file) => ({
      url: URL.createObjectURL(file),
      resourceType: file.type.startsWith('video/') ? 'video' : 'image',
    }));
    setLocalPreviews(next);
    setActiveIndex(0);
    return () => next.forEach((p) => URL.revokeObjectURL(p.url));
  }, [files]);

  const savedMedia = getPostMedia(post);
  const displayMedia = localPreviews.length > 0 ? localPreviews : savedMedia;
  const safeIndex = displayMedia.length > 0 ? Math.min(activeIndex, displayMedia.length - 1) : 0;
  const currentMedia = displayMedia[safeIndex];

  const handleFilesChange = (e) => {
    const picked = Array.from(e.target.files || []);
    e.target.value = '';
    if (picked.length === 0) return;
    const valid = picked.filter((f) => {
      if (!ALLOWED_MEDIA_TYPES.includes(f.type)) {
        toast.error('Nieobsługiwany format: ' + f.name);
        return false;
      }
      if (f.size > MAX_MEDIA_BYTES) {
        toast.error('Plik przekracza 30 MB: ' + f.name);
        return false;
      }
      return true;
    });
    if (valid.length > MAX_MEDIA_FILES) {
      toast.warning('Maksymalnie ' + MAX_MEDIA_FILES + ' plików');
    }
    setFiles(valid.slice(0, MAX_MEDIA_FILES));
  };

  const updateImageSubmitHandler = (e) => {
    e.preventDefault();
    if (files.length === 0) return toast.warning('Nie wybrałeś żadnego pliku!');
    const formData = new FormData();
    files.forEach((f) => formData.append('media', f));
    dispatch(updatePostImage(formData, post?._id));
    setFiles([]);
  };

  const deletePostHandler = () => {
    swal({
      title: 'Czy jesteś pewien?',
      text: 'Po usunięciu nie będzie można odzyskać tego posta!',
      icon: 'warning',
      buttons: true,
      dangerMode: true,
    }).then((isOk) => {
      if (isOk) {
        dispatch(deletePost(post?._id));
        navigate('/profile/' + user?._id);
      }
    });
  };

  return (
    <section className={'post-details'}>
      <div className={'post-details-image-wrapper'}>
        <div className={'post-details-media-stage'}>
          {currentMedia && isVideoItem(currentMedia) ? (
            <video key={currentMedia.url} src={currentMedia.url} controls playsInline preload={'metadata'} className={'post-details-image'} />
          ) : (
            <img src={currentMedia?.url || ''} alt={post?.title || '...'} className={'post-details-image'} />
          )}
          {displayMedia.length > 1 && (
            <>
              <button type={'button'} className={'post-gallery-nav prev'} onClick={() => setActiveIndex((i) => (i - 1 + displayMedia.length) % displayMedia.length)} aria-label={'Poprzedni'}>‹</button>
              <button type={'button'} className={'post-gallery-nav next'} onClick={() => setActiveIndex((i) => (i + 1) % displayMedia.length)} aria-label={'Następny'}>›</button>
            </>
          )}
        </div>
        {displayMedia.length > 1 && (
          <div className={'post-details-thumbs'}>
            {displayMedia.map((item, idx) => (
              <button key={item.url + '-' + idx} type={'button'} className={'post-details-thumb ' + (idx === safeIndex ? 'active' : '')} onClick={() => setActiveIndex(idx)}>
                {isVideoItem(item) ? (
                  <span className={'post-details-thumb-video'}>▶ Wideo</span>
                ) : (
                  <img src={item.url} alt={'Miniatura ' + (idx + 1)} className={'post-details-thumb-img'} />
                )}
              </button>
            ))}
          </div>
        )}
        {user?._id === post?.user?._id && (
          <form onSubmit={updateImageSubmitHandler} className={'update-post-image-form'}>
            <label htmlFor={'file'} className={'update-post-label'}>
              <i className={'bi bi-camera-fill'}></i>
              Wybierz nowe zdjęcia / film
            </label>
            <input className={'update-post-file-input'} type={'file'} name={'file'} id={'file'} multiple accept={ALLOWED_MEDIA_ACCEPT} onChange={handleFilesChange} />
            <button type={'submit'}>Wyślij</button>
            {files.length > 0 && <small className={'update-post-count'}>Wybrano plików: {files.length}</small>}
          </form>
        )}
      </div>
      <h2 className={'post-details-title'}>{post?.title}</h2>
      <div className={'post-details-user-info'}>
        <img src={post?.user?.profilePhoto?.url} alt={'...'} className={'post-details-user-image'} />
        <div className={'post-details-user'}>
          <strong><Link to={'/profile/' + post?.user?._id}>{post?.user?.username}</Link></strong>
          <span>{new Date(post?.createdAt).toLocaleDateString('pl', { year: 'numeric', month: '2-digit', day: '2-digit' })}</span>
        </div>
      </div>
      <p className={'post-details-description'}>{post?.description}</p>
      <div className={'post-details-icon-wrapper'}>
        <div>
          {user && (<i onClick={() => dispatch(toggleLikePost(post?._id))} className={post?.likes?.includes(user._id) ? 'bi bi-hand-thumbs-up-fill' : 'bi bi-hand-thumbs-up'}></i>)}
          <small>{post?.likes?.length || 0} likes</small>
        </div>
        {user?._id === post?.user?._id && (
          <div>
            <i onClick={() => setUpdatePost(true)} className={'bi bi-pencil-square'}></i>
            <i onClick={deletePostHandler} className={'bi bi-trash3-fill'}></i>
          </div>
        )}
      </div>
      {user ? (<AddComment postId={post?._id} />) : (<p className={'post-details-info-write'}>Aby napisać komentarz, należy się najpierw zalogować</p>)}
      <CommentList comments={post?.comments} />
      {updatePost && <UpdatePostModal post={post} setUpdatePost={setUpdatePost} />}
      <button className={'back-button'} onClick={() => navigate(-1)}>Cofnij</button>
    </section>
  );
};

export default PostDetails;
