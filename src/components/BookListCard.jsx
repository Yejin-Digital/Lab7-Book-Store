import './BookListCard.css';

function BookListCard(props) {
  const handleClick = () => {
    // 이미 선택된 상태라면 선택 해제, 아니면 선택
    if (props.isOnLoan) {
      return;
    }

    if (props.isSelected) {
      props.onSelect(null); // 선택 해제
    } else {
      props.onSelect(props.id); // 선택
    }
  };

  const handleDetailClick = (event) => {
    event.stopPropagation();
    if (props.onShowDetail) {
      props.onShowDetail(props.id);
    }
  };

  return (
    <div
      className={`bookCard${props.isSelected ? ' selected' : ''}`}
      id="myBook"
      onClick={handleClick}
      data-disabled={props.isOnLoan ? 'true' : 'false'}
    >
      {props.isOnLoan && <div className="on-loan-badge">On loan</div>}
      <div className="bookImage">
        <img src={props.image} alt="Book cover" />
      </div>
      <div className="bookInfo">
        <div className="bookAuthor">
          <span>by {props.author}</span>
        </div>
        <button className="detail-button" onClick={handleDetailClick}>
          Detail
        </button>
      </div>
    </div>
  );
}

export default BookListCard;
