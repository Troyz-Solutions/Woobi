from PIL import Image
import numpy as np

im = Image.open("female_final_img_0.jpg")
arr = np.array(im)
print("Image shape:", arr.shape)
# Mean color
print("Mean RGB:", arr.mean(axis=(0,1)))

# Let's inspect what is in female_final_img_0.jpg
# Check if there are pink pixels (high R, medium G, medium B, e.g. R > 180, G in 100-160, B in 120-180)
pink_mask = (arr[:,:,0] > 180) & (arr[:,:,1] > 100) & (arr[:,:,1] < 170) & (arr[:,:,2] > 120) & (arr[:,:,2] < 190)
print("Pink pixel count:", np.sum(pink_mask))

# Check blue pixels
blue_mask = (arr[:,:,2] > arr[:,:,0] + 20) & (arr[:,:,2] > 30)
print("Blue pixel count:", np.sum(blue_mask))
