import React from 'react';
import { Database, Key, Settings, CheckCircle, Image } from 'lucide-react';

export function SetupGuide() {
  const steps = [
    {
      icon: Database,
      title: 'Create Supabase Project',
      description: 'Go to supabase.com and create a new project',
      action: 'Visit Supabase',
      link: 'https://supabase.com'
    },
    {
      icon: Image,
      title: 'Setup Cloudinary',
      description: 'Create a Cloudinary account for image uploads',
      action: 'Visit Cloudinary',
      link: 'https://cloudinary.com'
    },
    {
      icon: Key,
      title: 'Get API Keys',
      description: 'Copy your project URL, anon key, and cloud name',
      action: 'Configure Keys',
      link: null
    },
    {
      icon: Settings,
      title: 'Test Integration',
      description: 'Use the built-in test tools to verify everything works',
      action: 'Run Tests',
      link: null
    }
  ];

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="max-w-4xl w-full">
        <div className="text-center mb-12">
          <Database className="mx-auto text-indigo-600 mb-4" size={64} />
          <h1 className="text-3xl font-bold text-gray-900 mb-4">
            Supabase Setup Required
          </h1>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            To use this Community AI Forum, you need to connect it to a Supabase project. 
            Follow these simple steps to get started.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          {steps.map((step, index) => {
            const Icon = step.icon;
            return (
              <div key={index} className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <div className="flex items-center justify-center w-12 h-12 bg-indigo-100 rounded-lg mb-4">
                  <Icon className="text-indigo-600" size={24} />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  {step.title}
                </h3>
                <p className="text-gray-600 text-sm mb-4">
                  {step.description}
                </p>
                {step.link && (
                  <a
                    href={step.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center text-indigo-600 hover:text-indigo-700 text-sm font-medium"
                  >
                    {step.action} →
                  </a>
                )}
              </div>
            );
          })}
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">
            Environment Variables Setup
          </h2>
          <p className="text-gray-600 mb-4">
            Create a <code className="bg-gray-100 px-2 py-1 rounded">.env</code> file in your project root with:
          </p>
          <div className="bg-gray-900 text-gray-100 p-4 rounded-lg font-mono text-sm">
            <div className="text-green-400"># Supabase Configuration</div>
            <div>VITE_SUPABASE_URL=https://your-project-id.supabase.co</div>
            <div>VITE_SUPABASE_ANON_KEY=your-anon-key-here</div>
            <div className="text-green-400 mt-2"># Cloudinary Configuration</div>
            <div>VITE_CLOUDINARY_CLOUD_NAME=your-cloud-name</div>
          </div>
          
          <div className="mt-6 space-y-4">
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <h3 className="font-medium text-blue-900 mb-2">Supabase Setup:</h3>
              <ul className="text-blue-800 text-sm space-y-1">
                <li>• Create project at supabase.com</li>
                <li>• Go to Settings → API to get your keys</li>
                <li>• Disable email confirmations in Auth settings</li>
              </ul>
            </div>
            
            <div className="p-4 bg-purple-50 border border-purple-200 rounded-lg">
              <h3 className="font-medium text-purple-900 mb-2">Cloudinary Setup:</h3>
              <ul className="text-purple-800 text-sm space-y-1">
                <li>• Create free account at cloudinary.com</li>
                <li>• Copy your Cloud Name from the dashboard</li>
                <li>• Create an unsigned upload preset named "forum_uploads":</li>
                <li className="ml-4">- Go to Settings → Upload → Upload presets</li>
                <li className="ml-4">- Click "Add upload preset"</li>
                <li className="ml-4">- Set Signing Mode to "Unsigned"</li>
                <li className="ml-4">- Set Preset name to "forum_uploads"</li>
                <li className="ml-4">- Save the preset</li>
              </ul>
            </div>
          </div>
          
          <div className="mt-4 p-4 bg-amber-50 border border-amber-200 rounded-lg">
            <p className="text-amber-800 text-sm">
              <strong>Important:</strong> You must create an unsigned upload preset named "forum_uploads" in your Cloudinary dashboard for image uploads to work. 
              Use the "Test Cloudinary\" page to verify your setup after configuration.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}