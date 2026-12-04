from PIL import Image

for p in ['female_final_img_0.jpg', 'male_final_img_0.jpg']:
    im = Image.open(p)
    im.thumbnail((512, 512))
    im.save(f"thumb_{p}")
    print(f"Saved thumb_{p}")
