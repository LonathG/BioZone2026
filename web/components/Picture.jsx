import Image from "next/image";

// An image from the media library. Shows nothing when none is chosen.
// Uploaded images with a known size go through next/image, which sends a
// WebP or AVIF copy sized for the screen. Others (such as preview content)
// are shown as they are.
const Picture = ({ image, alt = "", sizes, width, preload = false, loading, ...props }) => {
	if (!image) return null;
	const text = image.alt || alt;
	if (image.src && image.width && image.height) {
		const shownWidth = width ? Math.min(width, image.width) : image.width;
		return (
			<Image
				src={image.src}
				alt={text}
				width={shownWidth}
				height={Math.round((image.height * shownWidth) / image.width)}
				sizes={sizes || (width ? `${shownWidth}px` : "100vw")}
				preload={preload}
				loading={preload ? undefined : loading}
				{...props}
			/>
		);
	}
	return <img src={image.url} alt={text} width={width} loading={loading} {...props} />;
};

export default Picture;
