import { useEffect, useState } from 'react';
import './BookDetail.css';
import { Button } from './Button';
import { searchBooks } from '../api/itbook';

function BookDetail({ product, onClose }) {
  const [similarBooks, setSimilarBooks] = useState([]);
  const [isLoadingSimilar, setIsLoadingSimilar] = useState(false);
  const [similarError, setSimilarError] = useState(null);

  useEffect(() => {
    if (!product) {
      return;
    }

    let ignore = false;
    const controller = new AbortController();

    const loadSimilarBooks = async () => {
      setIsLoadingSimilar(true);
      setSimilarError(null);

      try {
        const results = await searchBooks('mongodb', 12, {
          signal: controller.signal,
        });

        if (ignore) {
          return;
        }

        const imagesOnly = results
          .filter((book) => book?.image)
          .map((book) => ({
            id: book.id,
            image: book.image,
            url: book.url || null,
          }));

        setSimilarBooks(imagesOnly);
      } catch (error) {
        if (ignore || error.name === 'AbortError') {
          return;
        }

        let message = error.message || 'Failed to load similar books.';
        if (error.message === 'Failed to fetch') {
          message =
            'Failed to retrieve similar books. Please try again in a moment.';
        } else if (error.message?.includes('status 403')) {
          message =
            'Your request has been denied (403). Please try again in a moment or select another book.';
        }

        setSimilarError(message);
      } finally {
        if (!ignore) {
          setIsLoadingSimilar(false);
        }
      }
    };

    loadSimilarBooks();

    return () => {
      ignore = true;
      controller.abort();
    };
  }, [product]);

  if (!product) {
    return null;
  }

  return (
    <div className="book-detail">
      <div className="book-detail__header">
        <h3>{product.title}</h3>
        <Button $quit onClick={onClose}>
          Back
        </Button>
      </div>
      <div className="book-detail__content">
        <div className="book-detail__image">
          {product.image ? (
            <img src={product.image} alt={`${product.title} cover`} />
          ) : (
            <div className="book-detail__image--placeholder">No Image</div>
          )}
        </div>
        <div className="book-detail__info">
          <p>
            <span>Author:</span> {product.author || ''}
          </p>
          <p>
            <span>Publisher:</span> {product.publisher || ''}
          </p>
          <p>
            <span>Publication Year:</span> {product.year || ''}
          </p>
          <p>
            <span>Language:</span> {product.language || ''}
          </p>
          <p>
            <span>Pages:</span> {product.pages || ''}
          </p>
          <p>
            <span>Price:</span> {product.price || ''}
          </p>
        </div>
      </div>
      <div className="book-detail__similarBooks">
        <h3>Similar Books</h3>
        {isLoadingSimilar && (
          <p className="book-detail__similarBooks__status">
            Loading similar books...
          </p>
        )}
        {similarError && (
          <p className="book-detail__similarBooks__status error">
            {similarError}
          </p>
        )}
        {!isLoadingSimilar && !similarError && similarBooks.length === 0 && (
          <p className="book-detail__similarBooks__status">
            유사한 도서를 찾지 못했습니다.
          </p>
        )}
        <div className="book-detail__similarBooks__list">
          {similarBooks.map((book) => (
            <a
              key={book.id}
              href={book.url || '#'}
              className="book-detail__similarBooks__item"
              target="_blank"
              rel="noopener noreferrer"
            >
              {book.image ? (
                <img src={book.image} alt={book.title} />
              ) : (
                <div className="book-detail__image--placeholder">No Image</div>
              )}
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}

export default BookDetail;
