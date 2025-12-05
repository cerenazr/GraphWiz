
import cv2
import numpy as np

def process_video(input_path, output_path):
    cap = cv2.VideoCapture(input_path)
    if not cap.isOpened():
        print(f"Error: Could not open video {input_path}")
        return

    width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    fps = cap.get(cv2.CAP_PROP_FPS)
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    
    print(f"Processing video: {width}x{height} @ {fps}fps, {total_frames} frames")

    fourcc = cv2.VideoWriter_fourcc(*'mp4v')
    out = cv2.VideoWriter(output_path, fourcc, fps, (width, height))

    # Parameters
    max_zoom = 1.6
    min_zoom = 1.0
    
    # State
    current_zoom = 1.0
    current_x = width / 2
    current_y = height / 2
    
    # Cursor red color range (Cypress default red cursor)
    lower_red1 = np.array([0, 100, 100])
    upper_red1 = np.array([10, 255, 255])
    lower_red2 = np.array([160, 100, 100])
    upper_red2 = np.array([180, 255, 255])

    # Smoothing
    alpha_pos = 0.05
    alpha_zoom = 0.05
    
    frames_since_cursor = 0
    idle_threshold = 60 # ~2 seconds at 30fps

    for i in range(total_frames):
        ret, frame = cap.read()
        if not ret:
            break
            
        if i % 100 == 0:
            print(f"Frame {i}/{total_frames}")

        # Detect cursor
        hsv = cv2.cvtColor(frame, cv2.COLOR_BGR2HSV)
        mask1 = cv2.inRange(hsv, lower_red1, upper_red1)
        mask2 = cv2.inRange(hsv, lower_red2, upper_red2)
        mask = mask1 + mask2
        
        # Dilate to make detector more robust
        kernel = np.ones((3,3), np.uint8)
        mask = cv2.dilate(mask, kernel, iterations=1)
        
        contours, _ = cv2.findContours(mask, cv2.RETR_TREE, cv2.CHAIN_APPROX_SIMPLE)
        
        target_zoom = min_zoom
        target_x = width / 2
        target_y = height / 2
        
        cursor_detected = False
        
        if contours:
            c = max(contours, key=cv2.contourArea)
            if cv2.contourArea(c) > 20: # Filter noise
                M = cv2.moments(c)
                if M["m00"] != 0:
                    cx = int(M["m10"] / M["m00"])
                    cy = int(M["m01"] / M["m00"])
                    
                    target_x = cx
                    target_y = cy
                    target_zoom = max_zoom
                    cursor_detected = True
                    frames_since_cursor = 0

        if not cursor_detected:
            frames_since_cursor += 1
            if frames_since_cursor < idle_threshold:
                # Hold last position/zoom for a bit before zooming out
                target_zoom = max_zoom
                target_x = current_x # Stay put? Or go to center? Let's stay put or follow last known? 
                # Better to stay put or drift to center?
                # Let's keep target_x/y as center if hidden, but we delay the zoom out
                pass 
            else:
                # Zoom out to full screen
                target_zoom = min_zoom
                target_x = width / 2
                target_y = height / 2

        # Update state
        current_zoom = current_zoom * (1 - alpha_zoom) + target_zoom * alpha_zoom
        
        # If zooming out, we want to center the camera
        # If zooming in, we follow the cursor
        
        current_x = current_x * (1 - alpha_pos) + target_x * alpha_pos
        current_y = current_y * (1 - alpha_pos) + target_y * alpha_pos
        
        # Calculate cropping box
        # Box size varies with zoom
        # visible_w = width / current_zoom
        
        visible_w = width / current_zoom
        visible_h = height / current_zoom
        
        # Clamp center so box is within image
        # min_x = visible_w / 2
        # max_x = width - visible_w / 2
        
        c_x = max(visible_w/2, min(current_x, width - visible_w/2))
        c_y = max(visible_h/2, min(current_y, height - visible_h/2))
        
        x1 = int(c_x - visible_w/2)
        y1 = int(c_y - visible_h/2)
        x2 = int(c_x + visible_w/2)
        y2 = int(c_y + visible_h/2)
        
        # Sanity check
        x1 = max(0, x1)
        y1 = max(0, y1)
        x2 = min(width, x2)
        y2 = min(height, y2)
        
        crop = frame[y1:y2, x1:x2]
        
        try:
            resized = cv2.resize(crop, (width, height), interpolation=cv2.INTER_LINEAR)
            out.write(resized)
        except Exception as e:
            print(f"Error resizing frame {i}: {e}")
            out.write(frame)

    cap.release()
    out.release()
    print("Done.")

if __name__ == "__main__":
    import os
    input_file = 'cypress/videos/demo.feature.mp4'
    if not os.path.exists(input_file):
        print(f"File not found: {input_file}")
    else:
        process_video(input_file, 'zoom_demo_video/processed.mp4')
