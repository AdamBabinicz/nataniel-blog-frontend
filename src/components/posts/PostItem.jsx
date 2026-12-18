import { Link } from 'react-router-dom';
import { getPostMedia, isVideoItem } from '../../utils/postMedia';

const PostItem = ({ post, username, userId }) => {
  const profileLink = userId ? '/profile/' + userId : '/profile/' + post?.user?._id;
  const mediaList = getPostMedia(post);
  const primary = mediaList.find((m) => !isVideoItem(m)) || mediaList[0];
  const photoCount = mediaList.filter((m) => !isVideoItem(m)).length;
  const videoCount = mediaList.filter((m) => isVideoItem(m)).length;

  return (
    <div className={'post-item'}>
      <div className={'post-item-image-wrapper'}>
        {primary && isVideoItem(primary) ? (
          <video src={primary.url} controls playsInline preload={'metadata'} className={'post-item-image'} />
        ) : (
          <img src={primary?.url || ''} alt={post?.title || '...'} className={'post-item-image'} />
        )}
        {(mediaList.length > 1 || videoCount > 0) && (
          <span className={'post-item-media-badge'}>
            {photoCount > 0 ? photoCount + ' zdj.' : ''}
            {photoCount > 0 && videoCount > 0 ? ' • ' : ''}
            {videoCount > 0 ? videoCount + ' wideo' : ''}
          </span>
        )}
      </div>
      <div className={'post-item-info-wrapper'}>
        <div className={'post-item-info'}>
          <div className={'post-item-author'}>
            <strong>Autor: </strong>
            <Link className={'post-item-username'} to={profileLink}>{username ? username : post?.user?.username}</Link>
          </div>
          <div className={'post-item-date'}>
            {new Date(post?.createdAt).toLocaleDateString('pl-PL', { year: 'numeric', month: '2-digit', day: '2-digit' })}
          </div>
        </div>
        <div className={'post-item-details'}>
          <h4 className={'post-item-title'}>{post?.title}</h4>
          <Link className={'post-item-category'} to={'/posts/categories/' + post?.category}>{post?.category}</Link>
        </div>
        <p className={'post-item-description'}>{post?.description}</p>
        <Link className={'post-item-link'} to={'/posts/details/' + post?._id}>Czytaj więcej ...</Link>
      </div>
    </div>
  );
};

export default PostItem;
