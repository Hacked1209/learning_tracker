import React, { useState, useEffect, useMemo } from 'react';
import { initializeApp } from 'firebase/app';
import { 
  getFirestore, 
  collection, 
  addDoc, 
  onSnapshot, 
  doc, 
  updateDoc, 
  deleteDoc,
  serverTimestamp 
} from 'firebase/firestore';
import { 
  getAuth, 
  signInAnonymously, 
  onAuthStateChanged,
  signInWithCustomToken
} from 'firebase/auth';
import { 
  Plus, 
  Trash2, 
  CheckCircle2, 
  Circle, 
  Moon, 
  Sun, 
  User, 
  Users, 
  ArrowRight,
  Layout,
  BookOpen,
  MoreVertical,
  X,
  Calendar,
  Map,
  Clock,
  Copy
} from 'lucide-react';

// --- Firebase Configuration & Initialization ---
const firebaseConfig = {
  apiKey: "AIzaSyCE5OB9s5ITkWJz7JFHqmdzIlMYJmyiX1s",
  authDomain: "learningtracker1209.firebaseapp.com",
  projectId: "learningtracker1209",
  storageBucket: "learningtracker1209.firebasestorage.app",
  messagingSenderId: "599161079918",
  appId: "1:599161079918:web:f698183a561c5dd1d17e7f"
};
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = "tracker_v1";
// --- Helper Components ---

const ProgressBar = ({ total, completed, mini = false }) => {
  const percentage = total === 0 ? 0 : Math.round((completed / total) * 100);
  
  const getColor = () => {
    if (percentage < 30) return 'bg-red-500';
    if (percentage < 70) return 'bg-yellow-500';
    return 'bg-emerald-500';
  };

  if (mini) {
    return (
       <div className="w-24 h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden mt-1">
        <div 
          className={`h-full transition-all duration-500 ease-out ${getColor()}`} 
          style={{ width: `${percentage}%` }}
        />
      </div>
    );
  }

  return (
    <div className="w-full mt-3">
      <div className="flex justify-between text-xs mb-1 font-medium text-slate-500 dark:text-slate-400">
        <span>Progress</span>
        <span>{percentage}%</span>
      </div>
      <div className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
        <div 
          className={`h-full transition-all duration-500 ease-out ${getColor()}`} 
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
};

const SubtopicItem = ({ subtopic, onToggle, onDelete }) => (
  <div className="flex items-center group py-1.5 animate-fadeIn">
    <button 
      onClick={() => onToggle(subtopic.id, !subtopic.completed)}
      className={`mr-2 transition-colors ${subtopic.completed ? 'text-emerald-500' : 'text-slate-300 dark:text-slate-600 hover:text-emerald-400'}`}
    >
      {subtopic.completed ? <CheckCircle2 size={18} /> : <Circle size={18} />}
    </button>
    <span className={`flex-grow text-sm transition-all ${subtopic.completed ? 'text-slate-400 line-through' : 'text-slate-700 dark:text-slate-200'}`}>
      {subtopic.title}
    </span>
    <button 
      onClick={() => onDelete(subtopic.id)}
      className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-red-500 transition-opacity p-1"
    >
      <X size={14} />
    </button>
  </div>
);

const TopicCard = ({ topic, onUpdate, onDelete, onCopy }) => {
  const [newSubtopic, setNewSubtopic] = useState('');
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const completedCount = topic.subtopics?.filter(s => s.completed).length || 0;
  const totalCount = topic.subtopics?.length || 0;

  const handleAddSubtopic = (e) => {
    e.preventDefault();
    if (!newSubtopic.trim()) return;
    
    const newSubItem = {
      id: crypto.randomUUID(),
      title: newSubtopic.trim(),
      completed: false
    };

    onUpdate(topic.id, {
      subtopics: [...(topic.subtopics || []), newSubItem]
    });
    setNewSubtopic('');
  };

  const handleToggleSubtopic = (subId, status) => {
    const updatedSubtopics = topic.subtopics.map(s => 
      s.id === subId ? { ...s, completed: status } : s
    );
    onUpdate(topic.id, { subtopics: updatedSubtopics });
  };

  const handleDeleteSubtopic = (subId) => {
    const updatedSubtopics = topic.subtopics.filter(s => s.id !== subId);
    onUpdate(topic.id, { subtopics: updatedSubtopics });
  };

  const moveTopic = (target) => {
    onUpdate(topic.id, { assignee: target });
    setIsMenuOpen(false);
  };

  return (
    <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700 p-5 mb-4 hover:shadow-md transition-shadow relative group">
      
      {/* Card Header */}
      <div className="flex justify-between items-start mb-2">
        <h3 className="font-bold text-lg text-slate-800 dark:text-white leading-tight pr-6">
          {topic.title}
        </h3>
        <div className="relative">
          <button 
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-full hover:bg-slate-100 dark:hover:bg-slate-700"
          >
            <MoreVertical size={16} />
          </button>
          
          {isMenuOpen && (
            <div className="absolute right-0 top-6 w-44 bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 shadow-xl rounded-lg z-20 py-1 overflow-hidden">
              <div className="px-3 py-2 text-xs font-semibold text-slate-400 uppercase tracking-wider">Actions</div>
              
              {/* Move Options */}
              {topic.assignee !== 'Pool' && (
                <button onClick={() => moveTopic('Pool')} className="w-full text-left px-4 py-2 text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center">
                  <ArrowRight size={14} className="mr-2" /> Return to Pool
                </button>
              )}
              {topic.assignee === 'Pool' && (
                <>
                  <button onClick={() => moveTopic('Chayan')} className="w-full text-left px-4 py-2 text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center">
                    <ArrowRight size={14} className="mr-2" /> Move to Chayan
                  </button>
                  <button onClick={() => moveTopic('Divyam')} className="w-full text-left px-4 py-2 text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center">
                    <ArrowRight size={14} className="mr-2" /> Move to Divyam
                  </button>
                </>
              )}

              {/* Copy Options (Clone) */}
              {topic.assignee !== 'Pool' && (
                <div className="border-t border-slate-100 dark:border-slate-700 mt-1 pt-1">
                   {topic.assignee !== 'Chayan' && (
                    <button onClick={() => { onCopy(topic, 'Chayan'); setIsMenuOpen(false); }} className="w-full text-left px-4 py-2 text-sm text-indigo-600 dark:text-indigo-400 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center">
                      <Copy size={14} className="mr-2" /> Copy to Chayan
                    </button>
                  )}
                  {topic.assignee !== 'Divyam' && (
                    <button onClick={() => { onCopy(topic, 'Divyam'); setIsMenuOpen(false); }} className="w-full text-left px-4 py-2 text-sm text-indigo-600 dark:text-indigo-400 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center">
                      <Copy size={14} className="mr-2" /> Copy to Divyam
                    </button>
                  )}
                </div>
              )}
             
              <div className="h-px bg-slate-100 dark:bg-slate-700 my-1"></div>
              <button 
                onClick={() => { onDelete(topic.id); setIsMenuOpen(false); }}
                className="w-full text-left px-4 py-2 text-sm text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 flex items-center"
              >
                <Trash2 size={14} className="mr-2" /> Delete
              </button>
            </div>
          )}
        </div>
      </div>
      
      {/* Date Display (if exists) */}
      {topic.targetDate && (
        <div className="flex items-center text-xs text-indigo-500 mb-2 font-medium">
            <Calendar size={12} className="mr-1" />
            Target: {new Date(topic.targetDate).toLocaleDateString()}
        </div>
      )}

      {/* Progress Bar */}
      <ProgressBar total={totalCount} completed={completedCount} />

      {/* Subtopics List */}
      <div className="mt-4 space-y-1">
        {topic.subtopics?.map(sub => (
          <SubtopicItem 
            key={sub.id} 
            subtopic={sub} 
            onToggle={handleToggleSubtopic}
            onDelete={handleDeleteSubtopic}
          />
        ))}
      </div>

      {/* Add Subtopic Input */}
      <form onSubmit={handleAddSubtopic} className="mt-4 flex items-center relative">
        <Plus size={16} className="absolute left-2 text-slate-400" />
        <input
          type="text"
          value={newSubtopic}
          onChange={(e) => setNewSubtopic(e.target.value)}
          placeholder="Add a step..."
          className="w-full pl-8 pr-3 py-1.5 text-sm bg-slate-50 dark:bg-slate-900/50 border border-transparent focus:border-indigo-500 rounded-md outline-none text-slate-700 dark:text-slate-200 placeholder:text-slate-400 transition-all"
        />
      </form>
    </div>
  );
};

const AddTopicModal = ({ isOpen, onClose, onAdd }) => {
  const [title, setTitle] = useState('');
  const [targetDate, setTargetDate] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (title.trim()) {
      onAdd(title, targetDate);
      setTitle('');
      setTargetDate('');
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-md p-6 transform transition-all scale-100">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-slate-800 dark:text-white">New Learning Topic</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
            <X size={24} />
          </button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              What do you want to learn?
            </label>
            <input
              autoFocus
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Advanced TypeScript Patterns"
              className="w-full px-4 py-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none transition-all dark:text-white"
            />
          </div>
          <div className="mb-6">
             <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Target Date (Optional)
            </label>
             <input
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className="w-full px-4 py-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none transition-all dark:text-white dark:color-white"
            />
          </div>
          <div className="flex justify-end gap-3">
            <button 
              type="button" 
              onClick={onClose}
              className="px-4 py-2 text-slate-600 dark:text-slate-300 font-medium hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button 
              type="submit"
              disabled={!title.trim()}
              className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg shadow-lg shadow-indigo-500/30 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Create Topic
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// --- Roadmap View Component ---

const RoadmapView = ({ topics, onUpdate }) => {
  const [activeUser, setActiveUser] = useState('Chayan');
  
  // Filter for active user
  const userTopics = topics.filter(t => t.assignee === activeUser);
  
  // Split into Scheduled and Unscheduled
  const scheduledTopics = userTopics
    .filter(t => t.targetDate)
    .sort((a, b) => new Date(a.targetDate) - new Date(b.targetDate));
    
  const unscheduledTopics = userTopics.filter(t => !t.targetDate);

  const handleDateChange = (id, newDate) => {
    onUpdate(id, { targetDate: newDate });
  };

  return (
    <div className="h-full flex flex-col md:flex-row gap-6 p-2 md:p-6 overflow-hidden">
      
      {/* Left Panel: Timeline */}
      <div className="flex-grow flex flex-col bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
        {/* User Toggle */}
        <div className="flex border-b border-slate-200 dark:border-slate-700">
          {['Chayan', 'Divyam'].map(user => (
            <button
              key={user}
              onClick={() => setActiveUser(user)}
              className={`flex-1 py-4 text-center font-bold text-sm transition-colors ${
                activeUser === user 
                  ? 'bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400 border-b-2 border-indigo-600' 
                  : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700'
              }`}
            >
              {user}'s Roadmap
            </button>
          ))}
        </div>

        {/* Timeline Area */}
        <div className="flex-grow overflow-y-auto p-8 custom-scrollbar relative">
          {scheduledTopics.length === 0 ? (
            <div className="text-center py-20 opacity-50">
              <Map size={48} className="mx-auto mb-4 text-slate-300 dark:text-slate-600" />
              <p className="text-slate-500 dark:text-slate-400">No scheduled milestones yet.</p>
              <p className="text-sm text-slate-400">Add dates to topics on the right to place them here.</p>
            </div>
          ) : (
            <div className="relative pl-8 border-l-2 border-indigo-200 dark:border-slate-700 space-y-8">
              {scheduledTopics.map((topic, index) => {
                 const completedCount = topic.subtopics?.filter(s => s.completed).length || 0;
                 const totalCount = topic.subtopics?.length || 0;
                 
                 return (
                  <div key={topic.id} className="relative animate-fadeIn">
                    {/* Dot on line */}
                    <div className="absolute -left-[41px] top-4 w-6 h-6 rounded-full border-4 border-white dark:border-slate-800 bg-indigo-500 shadow-md z-10"></div>
                    
                    <div className="bg-slate-50 dark:bg-slate-900/50 rounded-lg p-4 border border-slate-100 dark:border-slate-700 hover:border-indigo-300 dark:hover:border-indigo-700 transition-colors relative">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2 pr-6">
                        <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-100 dark:bg-indigo-900/30 px-2 py-1 rounded-md uppercase tracking-wider flex items-center w-fit">
                          <Calendar size={12} className="mr-1" />
                          {new Date(topic.targetDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                        </span>
                        <input 
                          type="date" 
                          value={topic.targetDate}
                          onChange={(e) => handleDateChange(topic.id, e.target.value)}
                          className="text-xs p-1 bg-transparent border border-slate-200 dark:border-slate-700 rounded text-slate-400 focus:text-slate-700 dark:focus:text-slate-200 outline-none"
                        />
                      </div>
                      <h3 className="font-bold text-slate-800 dark:text-white mb-2">{topic.title}</h3>
                      <ProgressBar total={totalCount} completed={completedCount} mini />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Right Panel: Unscheduled / Backlog */}
      <div className="w-full md:w-80 flex-none flex flex-col bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden">
        <div className="p-4 bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
           <h3 className="font-bold text-slate-700 dark:text-slate-300 flex items-center">
             <Clock size={16} className="mr-2" /> Unscheduled
           </h3>
        </div>
        <div className="flex-grow overflow-y-auto p-4 space-y-3 custom-scrollbar">
           {unscheduledTopics.length === 0 && (
             <div className="text-center py-10 text-xs text-slate-400">
               All topics scheduled!
             </div>
           )}
           {unscheduledTopics.map(topic => (
             <div key={topic.id} className="bg-white dark:bg-slate-800 p-3 rounded-lg border border-slate-200 dark:border-slate-700 shadow-sm relative">
               <h4 className="text-sm font-medium text-slate-800 dark:text-slate-200 mb-2 pr-4">{topic.title}</h4>
               <div className="flex items-center text-xs text-slate-500">
                 <label className="mr-2">Schedule:</label>
                 <input 
                    type="date" 
                    onChange={(e) => handleDateChange(topic.id, e.target.value)}
                    className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-600 rounded px-1 py-0.5 outline-none focus:border-indigo-500"
                  />
               </div>
             </div>
           ))}
        </div>
      </div>
    </div>
  );
};


// --- Main Application Component ---

export default function App() {
  const [user, setUser] = useState(null);
  const [topics, setTopics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [darkMode, setDarkMode] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [viewMode, setViewMode] = useState('board'); // 'board' or 'roadmap'

  // Authentication
  useEffect(() => {
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (error) {
        console.error("Auth error:", error);
      }
    };
    initAuth();

    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });
    return () => unsubscribe();
  }, []);

  // Firestore Sync
  useEffect(() => {
    if (!user) return;

    const collectionRef = collection(db, 'artifacts', appId, 'public', 'data', 'learning_topics');

    const unsubscribe = onSnapshot(collectionRef, 
      (snapshot) => {
        const fetchedTopics = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
        
        fetchedTopics.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        
        setTopics(fetchedTopics);
        setLoading(false);
      },
      (error) => {
        console.error("Firestore error:", error);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [user]);

  // Actions
  const addTopic = async (title, targetDate) => {
    if (!user) return;
    try {
      const collectionRef = collection(db, 'artifacts', appId, 'public', 'data', 'learning_topics');
      await addDoc(collectionRef, {
        title,
        assignee: 'Pool',
        subtopics: [],
        targetDate: targetDate || '',
        createdAt: Date.now(),
        createdBy: user.uid
      });
    } catch (e) {
      console.error("Error adding topic:", e);
    }
  };

  const updateTopic = async (id, data) => {
    if (!user) return;
    try {
      const docRef = doc(db, 'artifacts', appId, 'public', 'data', 'learning_topics', id);
      await updateDoc(docRef, data);
    } catch (e) {
      console.error("Error updating topic:", e);
    }
  };

  const deleteTopic = async (id) => {
    if (!user) return;
    try {
      const docRef = doc(db, 'artifacts', appId, 'public', 'data', 'learning_topics', id);
      await deleteDoc(docRef);
    } catch (e) {
      console.error("Error deleting topic:", e);
    }
  };

  const copyTopic = async (originalTopic, targetAssignee) => {
    if (!user) return;
    try {
      const collectionRef = collection(db, 'artifacts', appId, 'public', 'data', 'learning_topics');
      
      // Deep copy subtopics and reset completed status
      const cleanSubtopics = (originalTopic.subtopics || []).map(s => ({
        id: crypto.randomUUID(),
        title: s.title,
        completed: false
      }));

      await addDoc(collectionRef, {
        title: originalTopic.title,
        assignee: targetAssignee,
        subtopics: cleanSubtopics,
        targetDate: '', // Reset date for the new copy
        createdAt: Date.now(),
        createdBy: user.uid,
        copiedFrom: originalTopic.id // Optional tracking
      });
    } catch (e) {
      console.error("Error copying topic:", e);
    }
  };

  // derived state for columns
  const poolTopics = topics.filter(t => t.assignee === 'Pool');
  const chayanTopics = topics.filter(t => t.assignee === 'Chayan');
  const divyamTopics = topics.filter(t => t.assignee === 'Divyam');

  return (
    <div className={`${darkMode ? 'dark' : ''} h-screen flex flex-col overflow-hidden bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-sans transition-colors duration-300`}>
      
      {/* Navbar */}
      <header className="flex-none bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 shadow-sm z-10 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="bg-indigo-600 p-2 rounded-lg">
            <BookOpen className="text-white h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">
              DevTracker
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Chayan & Divyam's Learning Path</p>
          </div>
        </div>

        <div className="flex items-center space-x-2 sm:space-x-4">
           {/* View Toggle */}
          <div className="hidden sm:flex bg-slate-100 dark:bg-slate-700 rounded-lg p-1 mr-2">
            <button 
              onClick={() => setViewMode('board')}
              className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all ${
                viewMode === 'board' 
                ? 'bg-white dark:bg-slate-600 text-indigo-600 dark:text-white shadow-sm' 
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-700'
              }`}
            >
              <Layout size={14} className="inline mr-1" /> Board
            </button>
            <button 
               onClick={() => setViewMode('roadmap')}
               className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all ${
                viewMode === 'roadmap' 
                ? 'bg-white dark:bg-slate-600 text-indigo-600 dark:text-white shadow-sm' 
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-700'
              }`}
            >
              <Map size={14} className="inline mr-1" /> Roadmap
            </button>
          </div>

          <button 
            onClick={() => setIsModalOpen(true)}
            className="flex items-center px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-full text-sm font-medium transition-all shadow-md shadow-indigo-500/20 active:scale-95"
          >
            <Plus size={16} className="mr-2" />
            <span className="hidden sm:inline">New Topic</span>
          </button>
          <button 
            onClick={() => setDarkMode(!darkMode)}
            className="p-2 rounded-full bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-yellow-400 hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors"
          >
            {darkMode ? <Sun size={20} /> : <Moon size={20} />}
          </button>
        </div>
      </header>
      
      {/* Mobile View Toggle (Visible only on small screens) */}
      <div className="sm:hidden px-4 py-2 bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 flex justify-center">
         <div className="flex bg-slate-100 dark:bg-slate-700 rounded-lg p-1 w-full max-w-xs">
            <button 
              onClick={() => setViewMode('board')}
              className={`flex-1 px-3 py-1.5 rounded-md text-xs font-bold transition-all text-center ${
                viewMode === 'board' 
                ? 'bg-white dark:bg-slate-600 text-indigo-600 dark:text-white shadow-sm' 
                : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              Board
            </button>
            <button 
               onClick={() => setViewMode('roadmap')}
               className={`flex-1 px-3 py-1.5 rounded-md text-xs font-bold transition-all text-center ${
                viewMode === 'roadmap' 
                ? 'bg-white dark:bg-slate-600 text-indigo-600 dark:text-white shadow-sm' 
                : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              Roadmap
            </button>
          </div>
      </div>

      {/* Main Content Area */}
      <main className="flex-grow overflow-hidden bg-slate-50 dark:bg-slate-900">
        
        {viewMode === 'board' ? (
          // --- BOARD VIEW ---
          <div className="h-full overflow-x-auto overflow-y-hidden p-6">
            <div className="h-full min-w-[1000px] grid grid-cols-3 gap-6">
              
              {/* Column 1: Common Pool */}
              <div className="flex flex-col h-full bg-slate-100/50 dark:bg-slate-800/30 rounded-2xl border border-slate-200/60 dark:border-slate-700/50">
                <div className="flex-none p-4 flex items-center justify-between border-b border-slate-200/60 dark:border-slate-700/50">
                  <div className="flex items-center space-x-2">
                    <div className="p-1.5 bg-slate-200 dark:bg-slate-700 rounded-md text-slate-600 dark:text-slate-300">
                      <Users size={16} />
                    </div>
                    <h2 className="font-bold text-slate-700 dark:text-slate-200">Common Pool</h2>
                  </div>
                  <span className="bg-slate-200 dark:bg-slate-700 px-2 py-0.5 rounded-full text-xs font-bold text-slate-600 dark:text-slate-300">
                    {poolTopics.length}
                  </span>
                </div>
                <div className="flex-grow overflow-y-auto p-4 custom-scrollbar">
                  {poolTopics.length === 0 && !loading && (
                    <div className="text-center py-10 opacity-50 border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-xl">
                      <p className="text-sm">No shared topics yet.</p>
                      <button onClick={() => setIsModalOpen(true)} className="text-indigo-500 text-sm font-medium mt-2 hover:underline">Add one?</button>
                    </div>
                  )}
                  {poolTopics.map(topic => (
                    <TopicCard key={topic.id} topic={topic} onUpdate={updateTopic} onDelete={deleteTopic} onCopy={copyTopic} />
                  ))}
                </div>
              </div>

              {/* Column 2: Chayan */}
              <div className="flex flex-col h-full bg-indigo-50/50 dark:bg-indigo-900/10 rounded-2xl border border-indigo-100 dark:border-indigo-900/30">
                <div className="flex-none p-4 flex items-center justify-between border-b border-indigo-100 dark:border-indigo-900/30">
                  <div className="flex items-center space-x-2">
                    <div className="w-8 h-8 rounded-full bg-indigo-100 dark:bg-indigo-800 flex items-center justify-center text-indigo-700 dark:text-indigo-300 font-bold text-xs border border-indigo-200 dark:border-indigo-700">
                      C
                    </div>
                    <h2 className="font-bold text-slate-800 dark:text-white">Chayan</h2>
                  </div>
                  <span className="bg-indigo-100 dark:bg-indigo-900/50 px-2 py-0.5 rounded-full text-xs font-bold text-indigo-700 dark:text-indigo-300">
                    {chayanTopics.length}
                  </span>
                </div>
                <div className="flex-grow overflow-y-auto p-4 custom-scrollbar">
                  {chayanTopics.length === 0 && !loading && (
                    <div className="text-center py-10 opacity-40">
                      <p className="text-sm text-slate-500 dark:text-slate-400">All caught up!</p>
                    </div>
                  )}
                  {chayanTopics.map(topic => (
                    <TopicCard key={topic.id} topic={topic} onUpdate={updateTopic} onDelete={deleteTopic} onCopy={copyTopic} />
                  ))}
                </div>
              </div>

              {/* Column 3: Divyam */}
              <div className="flex flex-col h-full bg-emerald-50/50 dark:bg-emerald-900/10 rounded-2xl border border-emerald-100 dark:border-emerald-900/30">
                <div className="flex-none p-4 flex items-center justify-between border-b border-emerald-100 dark:border-emerald-900/30">
                  <div className="flex items-center space-x-2">
                    <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-800 flex items-center justify-center text-emerald-700 dark:text-emerald-300 font-bold text-xs border border-emerald-200 dark:border-emerald-700">
                      D
                    </div>
                    <h2 className="font-bold text-slate-800 dark:text-white">Divyam</h2>
                  </div>
                  <span className="bg-emerald-100 dark:bg-emerald-900/50 px-2 py-0.5 rounded-full text-xs font-bold text-emerald-700 dark:text-emerald-300">
                    {divyamTopics.length}
                  </span>
                </div>
                <div className="flex-grow overflow-y-auto p-4 custom-scrollbar">
                  {divyamTopics.length === 0 && !loading && (
                    <div className="text-center py-10 opacity-40">
                      <p className="text-sm text-slate-500 dark:text-slate-400">Ready to learn?</p>
                    </div>
                  )}
                  {divyamTopics.map(topic => (
                    <TopicCard key={topic.id} topic={topic} onUpdate={updateTopic} onDelete={deleteTopic} onCopy={copyTopic} />
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : (
          // --- ROADMAP VIEW ---
          <RoadmapView topics={topics} onUpdate={updateTopic} />
        )}
      </main>

      {/* Modals */}
      <AddTopicModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        onAdd={addTopic} 
      />
      
      {/* CSS for custom scrollbar */}
      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background-color: rgba(156, 163, 175, 0.5);
          border-radius: 20px;
        }
        .dark .custom-scrollbar::-webkit-scrollbar-thumb {
          background-color: rgba(75, 85, 99, 0.5);
        }
      `}</style>
    </div>
  );
}
