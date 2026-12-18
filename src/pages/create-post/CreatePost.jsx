import './create-post.css';
import { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { createPost } from '../../redux/apiCalls/postApiCall';
import { Oval } from 'react-loader-spinner';
import { fetchCategories } from '../../redux/apiCalls/categoryApiCall';
import { ALLOWED_MEDIA_ACCEPT, ALLOWED_MEDIA_TYPES, MAX_MEDIA_BYTES, MAX_MEDIA_FILES } from '../../utils/postMedia';

const CreatePost = () => {
  const dispatch = useDispatch();
  const { loading, isPostCreated } = useSelector((state) => state.post);
  const { categories } = useSelector((state) => state.category);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [files, setFiles] = useState([]);
  const [previews, setPreviews] = useState([]);

  useEffect(() => {
    const next = files.map((file) => ({
      key: file.name + '-' + file.size + '-' + file.lastModified,
      url: URL.createObjectURL(file),
      isVideo: file.type.startsWith('video/'),
      name: file.name,
    }));
    setPreviews(next);
    return () => next.forEach((p) => URL.revokeObjectURL(p.url));
  }, [files]);

  const handleFilesChange = (e) => {
    const picked = Array.from(e.target.files || []);
    e.target.value = '';
    if (picked.length === 0) return;
    const valid = [];
    for (const file of picked) {
      if (!ALLOWED_MEDIA_TYPES.includes(file.type)) {
        toast.error('Nieobsługiwany format: ' + file.name);
        continue;
      }
      if (file.size > MAX_MEDIA_BYTES) {
        toast.error('Plik przekracza 30 MB: ' + file.name);
        continue;
      }
      valid.push(file);
    }
    setFiles((prev) => {
      const merged = [...prev];
      for (const f of valid) {
        if (!merged.some((m) => m.name === f.name && m.size === f.size && m.lastModified === f.lastModified)) {
          merged.push(f);
        }
      }
      if (merged.length > MAX_MEDIA_FILES) {
        toast.warning('Maksymalnie ' + MAX_MEDIA_FILES + ' plików w jednym poście');
        return merged.slice(0, MAX_MEDIA_FILES);
      }
      return merged;
    });
  };

  const removeFileAt = (idx) => {
    setFiles((prev) => prev.filter((_, i) => i !== idx));
  };

  const formSubmitHandler = (e) => {
    e.preventDefault();
    if (title.trim() === '') return toast.error('Tytuł postu jest wymagany');
    if (category.trim() === '') return toast.error('Temat postu jest wymagany');
    if (description.trim() === '') return toast.error('Treść postu jest wymagana');
    if (files.length === 0) return toast.error('Dodaj co najmniej jedno zdjęcie lub film');

    const formData = new FormData();
    files.forEach((f) => formData.append('media', f));
    formData.append('title', title);
    formData.append('description', description);
    formData.append('category', category);

    dispatch(createPost(formData));
  };

  const navigate = useNavigate();
  useEffect(() => {
    if (isPostCreated) navigate('/');
  }, [isPostCreated, navigate]);

  useEffect(() => {
    dispatch(fetchCategories());
  }, [dispatch]);

  return (
    <section className={'create-post'}>
      <h2 className={'create-post-title'}>Dodawanie nowego posta</h2>
      <form onSubmit={formSubmitHandler} className={'create-post-form'}>
        <input type={'text'} placeholder={'Tytuł posta'} className={'create-post-input'} value={title} onChange={(e) => setTitle(e.target.value)} />
        <select value={category} onChange={(e) => setCategory(e.target.value)} className={'create-post-input'}>
          <option disabled value={''}>Wybór tematu</option>
          {categories.map((cat) => (
            <option key={cat._id} value={cat.title}>{cat.title}</option>
          ))}
        </select>
        <textarea className={'create-post-textarea'} rows={'5'} placeholder={'Treść postu'} value={description} onChange={(e) => setDescription(e.target.value)}></textarea>
        <input type={'file'} name={'file'} id={'file'} multiple accept={ALLOWED_MEDIA_ACCEPT} className={'create-post-upload'} onChange={handleFilesChange} />
        <small className={'create-post-hint'}>Możesz wybrać kilka zdjęć i/lub film (JPG, PNG, WEBP, GIF, MP4, WEBM, MOV — maks. 10 plików, 30 MB/plik)</small>
        {previews.length > 0 && (
          <div className={'create-post-previews'}>
            {previews.map((item, idx) => (
              <div key={item.key} className={'create-post-preview-item'}>
                {item.isVideo ? (
                  <video src={item.url} muted preload={'metadata'} className={'create-post-preview-media'} />
                ) : (
                  <img src={item.url} alt={item.name} className={'create-post-preview-media'} />
                )}
                <button type={'button'} className={'create-post-preview-remove'} onClick={() => removeFileAt(idx)} aria-label={'Usuń plik'}>×</button>
              </div>
            ))}
          </div>
        )}
        <button type={'submit'} className={'create-post-btn'} disabled={loading}>
          {loading ? (
            <Oval height={50} width={50} color={'#4fa94d'} visible={true} ariaLabel={'oval-loading'} secondaryColor={'#4fa94d'} strokeWidth={2} strokeWidthSecondary={2} />
          ) : ('Wyślij')}
        </button>
      </form>
    </section>
  );
};

export default CreatePost;
