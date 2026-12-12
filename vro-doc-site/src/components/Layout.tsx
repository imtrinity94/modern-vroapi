
import { useState, useEffect } from 'react';
import { Link, Outlet } from 'react-router-dom';
import { useTheme } from '../hooks/useUIState';
import { ThemeToggle } from './UIToggles';
import { Slack, Star, Github, ExternalLink, BookOpen, Mail, Bot } from 'lucide-react';
import GlobalSearch from './GlobalSearch';
import BackToTopButton from './BackToTopButton';

// Shown in the top bar and the footer. Update it with every release (see RELEASE.md).
const SITE_VERSION = '1.6.0';

const Layout: React.FC = () => {
    const { theme, toggleTheme } = useTheme();
    const [starCount, setStarCount] = useState<number | null>(null);
    const [isVisible, setIsVisible] = useState(true);
    const [lastScrollY, setLastScrollY] = useState(0);

    useEffect(() => {
        // Fetch real-time GitHub stars
        fetch('https://api.github.com/repos/imtrinity94/modern-vroapi')
            .then(res => res.json())
            .then(data => {
                if (data.stargazers_count) {
                    setStarCount(data.stargazers_count);
                }
            })
            .catch(() => { /* Fallback to hidden count */ });
    }, []);

    useEffect(() => {
        const handleScroll = () => {
            const currentScrollY = window.scrollY;

            // Show header if scrolling up or at the very top
            if (currentScrollY < lastScrollY || currentScrollY < 10) {
                setIsVisible(true);
            }
            // Hide header if scrolling down and not at the top
            else if (currentScrollY > lastScrollY && currentScrollY > 100) {
                setIsVisible(false);
            }

            setLastScrollY(currentScrollY);
        };

        window.addEventListener('scroll', handleScroll, { passive: true });
        return () => window.removeEventListener('scroll', handleScroll);
    }, [lastScrollY]);

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans selection:bg-indigo-500 selection:text-white transition-colors duration-300">
            <header className={`sticky top-0 z-50 w-full backdrop-blur-md border-b border-slate-800 bg-slate-950/95 transition-transform duration-300 ${isVisible ? 'translate-y-0' : '-translate-y-full'}`}>
                <div className="container mx-auto px-4 md:px-6 h-14 md:h-16 flex items-center justify-between gap-2 sm:gap-4 xl:gap-8">
                    <Link to="/" className="flex items-center gap-2 md:gap-3 min-w-0 sm:shrink-0">
                        <div className="w-8 h-8 md:w-10 md:h-10 flex items-center justify-center shrink-0">
                            <img src={`${import.meta.env.BASE_URL}logo.png`} alt="VCF Orchestrator Plugin" className="w-full h-full object-contain" />
                        </div>
                        <div className="flex items-center gap-3 min-w-0">
                            <span className="text-base sm:text-xl xl:text-2xl font-extrabold text-white leading-tight transition-opacity hover:opacity-90 tracking-tight truncate">
                                modernvroapi.in
                            </span>
                            <span className="hidden md:inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold tracking-widest uppercase bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                                {SITE_VERSION}
                            </span>
                        </div>
                    </Link>

                    <nav className="hidden xl:flex items-center gap-6 text-sm font-medium text-slate-300 whitespace-nowrap">
                        <Link
                            to="/mcp"
                            className="hover:text-white transition-colors flex items-center gap-1"
                        >
                            <Bot size={15} /> MCP for AI
                        </Link>
                        <a
                            href="https://vroapi.com"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hover:text-white transition-colors flex items-center gap-1"
                        >
                            Legacy vroapi <ExternalLink size={14} />
                        </a>
                        <a
                            href="https://techdocs.broadcom.com/us/en/vmware-cis/vcf/vcf-9-0-and-later/9-0/configuration-of-vmware-cloud-foundation-operations-orchestrator.html"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hover:text-white transition-colors flex items-center gap-1"
                        >
                            Official Docs <ExternalLink size={14} />
                        </a>
                    </nav>

                    <div className="flex items-center gap-2 md:gap-4 shrink-0">
                        <div className="hidden sm:block">
                            <GlobalSearch />
                        </div>

                        <div className="flex items-center gap-2">
                            <Link
                                to="/mcp"
                                className="xl:hidden p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-all"
                                title="MCP server for AI assistants"
                            >
                                <Bot size={20} />
                            </Link>
                            <a
                                href="https://modernvroapi.slack.com/"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="hidden md:block p-2 rounded-lg text-slate-400 hover:text-[#ECB22E] hover:bg-slate-800 transition-all"
                                title="Join our Slack"
                            >
                                <Slack size={20} />
                            </a>
                            <a
                                href="https://github.com/imtrinity94/modern-vroapi/stargazers"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center gap-2 px-2 sm:px-3 py-1.5 rounded-lg bg-white text-slate-900 hover:bg-slate-100 transition-all text-sm font-semibold shadow-sm group"
                            >
                                <Star size={16} fill="currentColor" className="text-amber-500 group-hover:scale-110 transition-transform" />
                                <span className="hidden 2xl:inline">Star</span>
                                {starCount !== null && (
                                    <span className="hidden sm:inline-block ml-1 px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-bold border border-slate-200">
                                        {starCount}
                                    </span>
                                )}
                            </a>
                        </div>

                        <div className="hidden md:block w-px h-6 bg-slate-800 mx-1" />

                        <ThemeToggle theme={theme} toggle={toggleTheme} />
                    </div>
                </div>
            </header>



            <main className="container mx-auto px-4 py-8">
                <Outlet />
            </main>

            <footer className="border-t border-slate-200 dark:border-slate-800 py-12 mt-12 bg-white dark:bg-slate-900/50">
                <div className="container mx-auto px-4 text-center">
                    <p className="text-slate-500 dark:text-slate-400 text-sm mb-6">
                        API Documentation for VCF Operations Orchestrator™ Plugins
                    </p>
                    <div className="flex flex-wrap justify-center items-center gap-x-6 gap-y-3">
                        <a
                            href="https://modernvroapi.slack.com/"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-2 text-slate-500 hover:text-[#4A154B] dark:hover:text-[#ECB22E] transition-colors font-medium"
                        >
                            <Slack size={18} />
                            <span>Slack Community</span>
                        </a>
                        <div className="hidden sm:block w-px h-4 bg-slate-200 dark:bg-slate-800" />
                        <a
                            href="https://github.com/imtrinity94/modern-vroapi"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-2 text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors font-medium"
                        >
                            <Github size={18} />
                            <span>GitHub Repository</span>
                        </a>
                        <div className="hidden sm:block w-px h-4 bg-slate-200 dark:bg-slate-800" />
                        <a
                            href="https://techdocs.broadcom.com/us/en/vmware-cis/vcf/vcf-9-0-and-later/9-0/configuration-of-vmware-cloud-foundation-operations-orchestrator.html"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-2 text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors font-medium"
                        >
                            <BookOpen size={18} />
                            <span>Official Broadcom Docs</span>
                        </a>
                    </div>

                    <div className="mt-10 pt-10 border-t border-slate-100 dark:border-slate-800/50 flex flex-col items-center gap-6">
                        <div className="flex flex-col md:flex-row items-center gap-4 text-center md:text-left">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full overflow-hidden border-2 border-indigo-500/20 p-0.5 shadow-lg shadow-indigo-500/10 bg-white dark:bg-slate-800">
                                    <img
                                        src={`${import.meta.env.BASE_URL}mayank.png`}
                                        alt="Mayank Goyal"
                                        className="w-full h-full object-cover rounded-full"
                                    />
                                </div>
                                <div className="flex flex-col">
                                    <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-[0.2em] leading-none mb-1">
                                        Developed & Maintained By
                                    </p>
                                    <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">Mayank Goyal</h4>
                                </div>
                            </div>

                            <div className="hidden md:block w-px h-8 bg-slate-200 dark:bg-slate-800" />

                            <a href="mailto:mayankgoyalmax@gmail.com" className="group flex items-center gap-2 px-4 py-2 rounded-full bg-slate-100 dark:bg-slate-800/50 hover:bg-indigo-50 dark:hover:bg-indigo-500/10 border border-slate-200 dark:border-slate-700/50 hover:border-indigo-500/30 transition-all">
                                <Mail size={14} className="text-slate-400 group-hover:text-indigo-500 transition-colors" />
                                <span className="text-xs font-medium text-slate-600 dark:text-slate-400 group-hover:text-indigo-600 dark:group-hover:text-indigo-300 transition-colors">
                                    mayankgoyalmax@gmail.com
                                </span>
                            </a>
                        </div>
                    </div>
                    <p className="text-xs text-slate-400 dark:text-slate-500 mt-8">
                        Last updated {__BUILD_DATE__} · v{SITE_VERSION}
                    </p>
                </div>
            </footer>
            <BackToTopButton />
        </div>
    );
};

export default Layout;
