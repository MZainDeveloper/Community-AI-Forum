/*
  # Add images column to posts table

  1. Changes
    - Add `images` column to posts table to store array of image URLs
    - This allows posts to have multiple images stored as URLs

  2. Notes
    - Images are stored as text array containing Cloudinary URLs
    - No breaking changes to existing data
*/

-- Add images column to posts table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'posts' AND column_name = 'images'
  ) THEN
    ALTER TABLE posts ADD COLUMN images text[] DEFAULT '{}';
  END IF;
END $$;