import React, { useState } from 'react';
import { Sparkles, Loader2 } from 'lucide-react';

interface AIGenerateButtonProps {
  onGenerate: (title: string, content: string, tags: string[]) => void;
}

export function AIGenerateButton({ onGenerate }: AIGenerateButtonProps) {
  const [isGenerating, setIsGenerating] = useState(false);

  const handleGenerate = async () => {
    setIsGenerating(true);
    
    try {
      // Simulate AI content generation
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Generate sample content
      const sampleTitles = [
        "The Future of Web Development: Trends to Watch",
        "Building Scalable Applications with Modern Architecture",
        "Modern JavaScript Techniques Every Developer Should Know",
        "React Best Practices for Production Applications",
        "TypeScript Tips and Tricks for Better Code Quality",
        "Understanding Database Design Patterns",
        "API Security Best Practices in 2024",
        "Performance Optimization Strategies for Web Apps"
      ];
      
      const sampleContents = [
        "Web development is rapidly evolving with new frameworks, tools, and methodologies emerging constantly. In this comprehensive guide, we'll explore the key trends that are shaping the future of web development, including serverless architecture, edge computing, and AI-powered development tools.\n\nThe landscape is shifting towards more efficient, scalable, and user-centric approaches. Developers need to stay updated with these changes to remain competitive and build applications that meet modern standards.",
        
        "Building applications that can handle growth effectively requires careful planning and the right architectural decisions. This post covers essential patterns and practices for creating scalable systems.\n\nWe'll discuss microservices architecture, database scaling strategies, caching mechanisms, and load balancing techniques. Understanding these concepts is crucial for any developer working on applications expected to serve thousands or millions of users.",
        
        "JavaScript has evolved significantly over the years, introducing powerful features that can dramatically improve your code quality and development experience.\n\nFrom ES6+ features like destructuring, async/await, and modules, to newer additions like optional chaining and nullish coalescing, modern JavaScript offers tools that make code more readable, maintainable, and efficient. Let's explore these features with practical examples.",
        
        "React has become the go-to library for building user interfaces, but writing production-ready React code requires following established best practices.\n\nThis guide covers component composition, state management, performance optimization, testing strategies, and code organization patterns that will help you build robust, maintainable React applications that scale with your team and user base.",
        
        "TypeScript brings static typing to JavaScript, helping developers catch errors early and write more maintainable code. However, getting the most out of TypeScript requires understanding its advanced features.\n\nWe'll explore utility types, conditional types, mapped types, and other advanced TypeScript features that can significantly improve your development workflow and code quality.",
        
        "Database design is fundamental to building efficient applications. Poor database design can lead to performance issues, data inconsistencies, and maintenance nightmares.\n\nThis post covers normalization principles, indexing strategies, relationship modeling, and performance optimization techniques. We'll also discuss when to use SQL vs NoSQL databases and how to design schemas that support your application's growth.",
        
        "API security is more critical than ever as applications become increasingly interconnected. A single security vulnerability can compromise entire systems.\n\nWe'll cover authentication strategies, authorization patterns, input validation, rate limiting, and other essential security measures. Learn how to protect your APIs from common attacks and implement security best practices from the ground up.",
        
        "Performance optimization is crucial for user experience and business success. Slow applications lead to user frustration and lost revenue.\n\nThis comprehensive guide covers frontend optimization techniques including code splitting, lazy loading, image optimization, and caching strategies. We'll also discuss backend optimization, database query optimization, and monitoring tools to help you identify and fix performance bottlenecks."
      ];
      
      const sampleTagSets = [
        ["web-development", "trends", "future", "technology"],
        ["scalability", "architecture", "backend", "microservices"],
        ["javascript", "es6", "frontend", "programming"],
        ["react", "components", "hooks", "best-practices"],
        ["typescript", "types", "development", "tooling"],
        ["database", "design", "sql", "performance"],
        ["api", "security", "authentication", "backend"],
        ["performance", "optimization", "frontend", "ux"]
      ];
      
      const randomIndex = Math.floor(Math.random() * sampleTitles.length);
      
      onGenerate(
        sampleTitles[randomIndex],
        sampleContents[randomIndex],
        sampleTagSets[randomIndex]
      );
    } catch (error) {
      console.error('Error generating content:', error);
      alert('Failed to generate content. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="mb-4">
      <button
        type="button"
        onClick={handleGenerate}
        disabled={isGenerating}
        className="inline-flex items-center px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-lg hover:from-purple-700 hover:to-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-sm"
      >
        {isGenerating ? (
          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
        ) : (
          <Sparkles className="w-4 h-4 mr-2" />
        )}
        {isGenerating ? 'Generating with AI...' : 'Generate Post with AI'}
      </button>
      <p className="text-xs text-gray-500 mt-1">
        Click to generate a sample post with AI-powered content suggestions
      </p>
    </div>
  );
}