/*
  # Community AI Forum Database Schema

  1. New Tables
    - `profiles`
      - `id` (uuid, references auth.users)
      - `username` (text, unique)
      - `avatar_url` (text, nullable)
      - `bio` (text, nullable)
      - `reputation_score` (integer, default 0)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)
    
    - `posts`
      - `id` (uuid, primary key)
      - `title` (text)
      - `content` (text)
      - `tags` (text array)
      - `author_id` (uuid, references profiles)
      - `vote_count` (integer, default 0)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)
    
    - `comments`
      - `id` (uuid, primary key)
      - `post_id` (uuid, references posts)
      - `content` (text)
      - `author_id` (uuid, references profiles)
      - `vote_count` (integer, default 0)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)
    
    - `votes`
      - `id` (uuid, primary key)
      - `user_id` (uuid, references profiles)
      - `target_id` (uuid, post or comment id)
      - `target_type` (enum: post, comment)
      - `vote_type` (enum: up, down)
      - `created_at` (timestamp)

  2. Security
    - Enable RLS on all tables
    - Add policies for authenticated users to manage their own data
    - Add policies for reading public data
</*/

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create custom types
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'vote_target_type') THEN
    CREATE TYPE vote_target_type AS ENUM ('post', 'comment');
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'vote_type') THEN
    CREATE TYPE vote_type AS ENUM ('up', 'down');
  END IF;
END $$;

-- Create profiles table
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username text UNIQUE NOT NULL,
  avatar_url text,
  bio text,
  reputation_score integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create posts table
CREATE TABLE IF NOT EXISTS posts (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  title text NOT NULL,
  content text NOT NULL,
  tags text[] DEFAULT '{}',
  author_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  vote_count integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create comments table
CREATE TABLE IF NOT EXISTS comments (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  post_id uuid NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  content text NOT NULL,
  author_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  vote_count integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create votes table
CREATE TABLE IF NOT EXISTS votes (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  target_id uuid NOT NULL,
  target_type vote_target_type NOT NULL,
  vote_type vote_type NOT NULL,
  created_at timestamptz DEFAULT now(),
  UNIQUE(user_id, target_id, target_type)
);

-- Enable Row Level Security
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE votes ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Public profiles are viewable by everyone"
  ON profiles FOR SELECT
  USING (true);

CREATE POLICY "Users can insert their own profile"
  ON profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update their own profile"
  ON profiles FOR UPDATE
  USING (auth.uid() = id);

-- Posts policies
CREATE POLICY "Posts are viewable by everyone"
  ON posts FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can create posts"
  ON posts FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = author_id);

CREATE POLICY "Users can update their own posts"
  ON posts FOR UPDATE
  USING (auth.uid() = author_id);

CREATE POLICY "Users can delete their own posts"
  ON posts FOR DELETE
  USING (auth.uid() = author_id);

-- Comments policies
CREATE POLICY "Comments are viewable by everyone"
  ON comments FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can create comments"
  ON comments FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = author_id);

CREATE POLICY "Users can update their own comments"
  ON comments FOR UPDATE
  USING (auth.uid() = author_id);

CREATE POLICY "Users can delete their own comments"
  ON comments FOR DELETE
  USING (auth.uid() = author_id);

-- Votes policies
CREATE POLICY "Users can view all votes"
  ON votes FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can create votes"
  ON votes FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own votes"
  ON votes FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own votes"
  ON votes FOR DELETE
  USING (auth.uid() = user_id);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS posts_author_id_idx ON posts(author_id);
CREATE INDEX IF NOT EXISTS posts_created_at_idx ON posts(created_at DESC);
CREATE INDEX IF NOT EXISTS comments_post_id_idx ON comments(post_id);
CREATE INDEX IF NOT EXISTS comments_author_id_idx ON comments(author_id);
CREATE INDEX IF NOT EXISTS votes_target_id_idx ON votes(target_id);
CREATE INDEX IF NOT EXISTS votes_user_id_idx ON votes(user_id);

-- Create function to update reputation scores
CREATE OR REPLACE FUNCTION update_reputation_score()
RETURNS trigger AS $$
DECLARE
  target_author_id uuid;
  point_change integer := 0;
  voter_points integer := 0;
BEGIN
  -- Get the author of the target (post or comment)
  IF NEW.target_type = 'post' THEN
    SELECT author_id INTO target_author_id FROM posts WHERE id = NEW.target_id;
  ELSE
    SELECT author_id INTO target_author_id FROM comments WHERE id = NEW.target_id;
  END IF;

  -- Calculate point changes based on vote type and target type
  IF NEW.vote_type = 'up' THEN
    IF NEW.target_type = 'post' THEN
      point_change := 10; -- +10 for post upvote
    ELSE
      point_change := 5;  -- +5 for comment upvote
    END IF;
    voter_points := 2; -- +2 for giving an upvote
  ELSE -- downvote
    point_change := -2; -- -2 for downvote received
    voter_points := 0;  -- no points for giving downvote
  END IF;

  -- Update target author's reputation
  UPDATE profiles 
  SET reputation_score = reputation_score + point_change
  WHERE id = target_author_id;

  -- Update voter's reputation (for upvotes only)
  IF voter_points > 0 THEN
    UPDATE profiles 
    SET reputation_score = reputation_score + voter_points
    WHERE id = NEW.user_id;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create function to handle reputation on vote deletion
CREATE OR REPLACE FUNCTION handle_vote_deletion()
RETURNS trigger AS $$
DECLARE
  target_author_id uuid;
  point_change integer := 0;
  voter_points integer := 0;
BEGIN
  -- Get the author of the target (post or comment)
  IF OLD.target_type = 'post' THEN
    SELECT author_id INTO target_author_id FROM posts WHERE id = OLD.target_id;
  ELSE
    SELECT author_id INTO target_author_id FROM comments WHERE id = OLD.target_id;
  END IF;

  -- Calculate point changes to reverse (opposite of what was added)
  IF OLD.vote_type = 'up' THEN
    IF OLD.target_type = 'post' THEN
      point_change := -10; -- reverse +10 for post upvote
    ELSE
      point_change := -5;  -- reverse +5 for comment upvote
    END IF;
    voter_points := -2; -- reverse +2 for giving an upvote
  ELSE -- downvote
    point_change := 2; -- reverse -2 for downvote received
    voter_points := 0; -- no change for downvote
  END IF;

  -- Update target author's reputation
  UPDATE profiles 
  SET reputation_score = reputation_score + point_change
  WHERE id = target_author_id;

  -- Update voter's reputation (for upvotes only)
  IF voter_points != 0 THEN
    UPDATE profiles 
    SET reputation_score = reputation_score + voter_points
    WHERE id = OLD.user_id;
  END IF;

  RETURN OLD;
END;
$$ LANGUAGE plpgsql;

-- Create triggers for reputation system
CREATE TRIGGER reputation_on_vote_insert
  AFTER INSERT ON votes
  FOR EACH ROW
  EXECUTE FUNCTION update_reputation_score();

CREATE TRIGGER reputation_on_vote_delete
  AFTER DELETE ON votes
  FOR EACH ROW
  EXECUTE FUNCTION handle_vote_deletion();

-- Create function to update vote counts
CREATE OR REPLACE FUNCTION update_vote_counts()
RETURNS trigger AS $$
BEGIN
  -- Update vote count for posts
  IF NEW.target_type = 'post' THEN
    UPDATE posts 
    SET vote_count = (
      SELECT COALESCE(SUM(CASE WHEN vote_type = 'up' THEN 1 ELSE -1 END), 0)
      FROM votes 
      WHERE target_id = NEW.target_id AND target_type = 'post'
    )
    WHERE id = NEW.target_id;
  -- Update vote count for comments
  ELSE
    UPDATE comments 
    SET vote_count = (
      SELECT COALESCE(SUM(CASE WHEN vote_type = 'up' THEN 1 ELSE -1 END), 0)
      FROM votes 
      WHERE target_id = NEW.target_id AND target_type = 'comment'
    )
    WHERE id = NEW.target_id;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create function to update vote counts on deletion
CREATE OR REPLACE FUNCTION update_vote_counts_on_delete()
RETURNS trigger AS $$
BEGIN
  -- Update vote count for posts
  IF OLD.target_type = 'post' THEN
    UPDATE posts 
    SET vote_count = (
      SELECT COALESCE(SUM(CASE WHEN vote_type = 'up' THEN 1 ELSE -1 END), 0)
      FROM votes 
      WHERE target_id = OLD.target_id AND target_type = 'post'
    )
    WHERE id = OLD.target_id;
  -- Update vote count for comments
  ELSE
    UPDATE comments 
    SET vote_count = (
      SELECT COALESCE(SUM(CASE WHEN vote_type = 'up' THEN 1 ELSE -1 END), 0)
      FROM votes 
      WHERE target_id = OLD.target_id AND target_type = 'comment'
    )
    WHERE id = OLD.target_id;
  END IF;

  RETURN OLD;
END;
$$ LANGUAGE plpgsql;

-- Create triggers for vote counting
CREATE TRIGGER update_vote_counts_on_insert
  AFTER INSERT ON votes
  FOR EACH ROW
  EXECUTE FUNCTION update_vote_counts();

CREATE TRIGGER update_vote_counts_on_delete_trigger
  AFTER DELETE ON votes
  FOR EACH ROW
  EXECUTE FUNCTION update_vote_counts_on_delete();