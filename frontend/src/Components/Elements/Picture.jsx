// An image from the media library. Shows nothing when none is chosen.
const Picture = ({ image, alt = "", ...props }) =>
	image ? <img src={image.url} alt={image.alt || alt} {...props} /> : null;

export default Picture;
