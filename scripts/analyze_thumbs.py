from PIL import Image

def analyze_img(path):
    im = Image.open(path)
    colors = im.getcolors(maxcolors=1000000)
    print(f"=== {path} ({im.size}) ===")
    # Sample a few regions
    w, h = im.size
    samples = [
        ("top-left", im.getpixel((w//4, h//4))),
        ("center", im.getpixel((w//2, h//2))),
        ("bottom-left", im.getpixel((w//4, 3*h//4))),
        ("bottom-right", im.getpixel((3*w//4, 3*h//4))),
    ]
    for name, col in samples:
        print(f"  {name}: {col}")

analyze_img("thumb_female_final_img_0.jpg")
analyze_img("thumb_male_final_img_0.jpg")
