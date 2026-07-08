import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { motion, useScroll, useTransform } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { FadeIn } from '@/components/animations/FadeIn'
import { StaggerChildren, StaggerItem } from '@/components/animations/StaggerChildren'
import { ScaleIn } from '@/components/animations/ScaleIn'
import { 
  Video, 
  Users, 
  MessageSquare, 
  Share2, 
  PenTool, 
  Shield, 
  Zap, 
  ChevronRight,
  Star,
  ArrowRight,
  Play,
  Sparkles,
  Globe,
  Lock,
  Infinity,
  Leaf,
  Sprout
} from 'lucide-react'

function Navbar() {
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20)
    }
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  return (
    <motion.nav
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.6, ease: [0.25, 0.25, 0.25, 0.75] }}
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
        scrolled 
          ? 'bg-background/80 backdrop-blur-xl border-b border-white/5 shadow-2xl shadow-black/20' 
          : 'bg-transparent'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <Link to="/" className="flex items-center space-x-3 group">
            <div className="w-10 h-10 bg-gradient-to-br from-lime-400 to-emerald-500 rounded-xl flex items-center justify-center shadow-lg shadow-lime-500/25 group-hover:shadow-lime-500/40 transition-all duration-300">
              <Leaf className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold font-display tracking-tight">
              <span className="gradient-text">Fresh</span>
              <span className="text-foreground">Connect</span>
            </span>
          </Link>
          
          <div className="hidden md:flex items-center space-x-8">
            {['Features', 'How it Works', 'FAQ'].map((item) => (
              <a 
                key={item}
                href={`#${item.toLowerCase().replace(' ', '-')}`} 
                className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors relative group"
              >
                {item}
                <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-gradient-to-r from-lime-400 to-emerald-500 group-hover:w-full transition-all duration-300" />
              </a>
            ))}
          </div>

          <div className="flex items-center space-x-3">
            <Link to="/login">
              <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground">
                Sign In
              </Button>
            </Link>
            <Link to="/register">
              <Button size="sm" className="bg-gradient-to-r from-lime-400 to-emerald-500 hover:from-lime-500 hover:to-emerald-600 text-black shadow-lg shadow-lime-500/25">
                Get Started
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </motion.nav>
  )
}

function HeroSection() {
  const { scrollY } = useScroll()
  const y = useTransform(scrollY, [0, 500], [0, 150])
  const opacity = useTransform(scrollY, [0, 300], [1, 0])
  const scale = useTransform(scrollY, [0, 300], [1, 0.95])

  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden">
      <div className="absolute inset-0">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-lime-500/20 via-background to-background" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,_var(--tw-gradient-stops))] from-emerald-500/10 via-transparent to-transparent" />
        <motion.div
          animate={{ scale: [1, 1.2, 1], rotate: [0, 45, 0] }}
          transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
          className="absolute -top-1/2 -right-1/4 w-[800px] h-[800px] bg-gradient-to-br from-lime-500/30 to-emerald-500/20 rounded-full blur-3xl"
        />
        <motion.div
          animate={{ scale: [1.2, 1, 1.2], rotate: [45, 0, 45] }}
          transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
          className="absolute -bottom-1/2 -left-1/4 w-[600px] h-[600px] bg-gradient-to-tr from-emerald-500/20 to-lime-500/10 rounded-full blur-3xl"
        />
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmZmZmYiIGZpbGwtb3BhY2l0eT0iMC4wMiI+PHBhdGggZD0iTTM2IDM0djJIMjR2LTJoMTJ6TTM2IDI2djJIMjR2LTJoMTJ6Ii8+PC9nPjwvZz48L3N2Zz4=')] opacity-20" />
      </div>

      <motion.div style={{ y, opacity, scale }} className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.8 }}
        >
          <Badge className="mb-8 px-5 py-2.5 text-sm bg-lime-500/10 text-lime-400 border border-lime-500/20 backdrop-blur-sm">
            <Sprout className="w-4 h-4 mr-2" />
            Fresh & Growing - New Features Weekly
          </Badge>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 0.8 }}
        >
          <h1 className="text-5xl sm:text-6xl lg:text-7xl xl:text-8xl font-bold font-display tracking-tight mb-8 leading-[1.1]">
            <span className="gradient-text">
              Video meetings
            </span>
            <br />
            <span className="text-foreground">
              that grow with
            </span>
            <br />
            <span className="text-emerald-400">
              your team
            </span>
          </h1>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6, duration: 0.8 }}
        >
          <p className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto mb-12 leading-relaxed font-light">
            Connect, collaborate, and grow together with crystal-clear video, 
            real-time whiteboarding, and seamless file sharing — all in one fresh platform.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8, duration: 0.8 }}
          className="flex flex-col sm:flex-row gap-4 justify-center mb-16"
        >
          <Link to="/register">
            <Button size="lg" className="group text-lg px-8 py-6 bg-gradient-to-r from-lime-400 to-emerald-500 hover:from-lime-500 hover:to-emerald-600 text-black shadow-xl shadow-lime-500/25 hover:shadow-lime-500/40 transition-all duration-300 font-semibold">
              Start for Free
              <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </Button>
          </Link>
          <Button size="lg" variant="outline" className="group text-lg px-8 py-6 border-2 border-lime-500/30 hover:bg-lime-500/5 backdrop-blur-sm text-white">
            <Play className="mr-2 w-5 h-5" />
            Watch Demo
          </Button>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1, duration: 0.8 }}
          className="flex flex-wrap items-center justify-center gap-6 text-sm text-muted-foreground"
        >
          <div className="flex items-center gap-2">
            <div className="flex">
              {[...Array(5)].map((_, i) => (
                <Star key={i} className="w-4 h-4 text-lime-400 fill-lime-400" />
              ))}
            </div>
            <span className="font-medium text-foreground">4.9/5 Rating</span>
          </div>
          <div className="w-px h-4 bg-white/10" />
          <div>
            <span className="font-bold text-foreground">10M+</span>
            <span className="ml-1">Users</span>
          </div>
          <div className="w-px h-4 bg-white/10" />
          <div>
            <span className="font-bold text-foreground">99.9%</span>
            <span className="ml-1">Uptime</span>
          </div>
          <div className="w-px h-4 bg-white/10" />
          <div>
            <span className="font-bold text-foreground">150+</span>
            <span className="ml-1">Countries</span>
          </div>
        </motion.div>
      </motion.div>

      <motion.div
        animate={{ y: [0, -20, 0] }}
        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
        className="absolute top-1/4 left-10 w-20 h-20 bg-lime-500/10 rounded-2xl rotate-12 backdrop-blur-xl border border-lime-500/20 hidden lg:block"
      />
      <motion.div
        animate={{ y: [0, 20, 0] }}
        transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
        className="absolute bottom-1/4 right-10 w-16 h-16 bg-emerald-500/10 rounded-full backdrop-blur-xl border border-emerald-500/20 hidden lg:block"
      />

      <motion.div
        animate={{ y: [0, 10, 0] }}
        transition={{ duration: 2, repeat: Infinity }}
        className="absolute bottom-8 left-1/2 -translate-x-1/2"
      >
        <div className="w-6 h-10 rounded-full border-2 border-white/10 flex items-start justify-center p-2">
          <motion.div
            animate={{ y: [0, 12, 0] }}
            transition={{ duration: 2, repeat: Infinity }}
            className="w-1.5 h-3 rounded-full bg-lime-400"
          />
        </div>
      </motion.div>
    </section>
  )
}

const features = [
  {
    icon: Video,
    title: "HD Video Calls",
    description: "Crystal clear video with up to 100 participants. Adaptive quality for any connection speed.",
    color: "from-lime-500 to-green-500"
  },
  {
    icon: MessageSquare,
    title: "Real-time Chat",
    description: "Built-in messaging with file sharing, emoji reactions, and threaded conversations.",
    color: "from-green-400 to-emerald-500"
  },
  {
    icon: PenTool,
    title: "Interactive Whiteboard",
    description: "Collaborate visually with real-time drawing, shapes, and sticky notes.",
    color: "from-emerald-500 to-teal-500"
  },
  {
    icon: Share2,
    title: "Screen Sharing",
    description: "Share your entire screen, specific windows, or browser tabs with one click.",
    color: "from-teal-400 to-cyan-500"
  },
  {
    icon: Sparkles,
    title: "AI Assistant",
    description: "Get meeting summaries, action items, and real-time transcription automatically.",
    color: "from-lime-400 to-yellow-500"
  },
  {
    icon: Lock,
    title: "Enterprise Security",
    description: "End-to-end encryption, waiting rooms, and meeting passwords keep you safe.",
    color: "from-green-500 to-lime-600"
  }
]

function FeaturesSection() {
  return (
    <section id="features" className="py-32 relative">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-lime-500/5 via-transparent to-transparent" />
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <FadeIn>
          <div className="text-center mb-20">
            <h2 className="text-4xl sm:text-5xl font-bold font-display mb-6">
              Everything you need for
              <br />
              <span className="gradient-text">fresh collaboration</span>
            </h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto font-light">
              Powerful features designed to make your meetings productive and engaging
            </p>
          </div>
        </FadeIn>

        <StaggerChildren>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, index) => (
              <StaggerItem key={index}>
                <motion.div whileHover={{ y: -8 }} transition={{ duration: 0.3 }}>
                  <Card className="group h-full glass-card hover-glow cursor-pointer">
                    <CardHeader>
                      <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${feature.color} p-0.5 mb-6`}>
                        <div className="w-full h-full rounded-2xl bg-background flex items-center justify-center">
                          <feature.icon className="w-6 h-6 text-foreground group-hover:scale-110 transition-transform" />
                        </div>
                      </div>
                      <CardTitle className="text-xl font-display">{feature.title}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <CardDescription className="text-base leading-relaxed">
                        {feature.description}
                      </CardDescription>
                    </CardContent>
                  </Card>
                </motion.div>
              </StaggerItem>
            ))}
          </div>
        </StaggerChildren>
      </div>
    </section>
  )
}

function StatsSection() {
  const stats = [
    { value: "10M+", label: "Active Users", icon: Users },
    { value: "1B+", label: "Meeting Minutes", icon: Video },
    { value: "99.9%", label: "Uptime SLA", icon: Infinity },
    { value: "150+", label: "Countries", icon: Globe }
  ]

  return (
    <section className="py-24 relative">
      <div className="absolute inset-0 bg-gradient-to-r from-lime-500/5 via-emerald-500/5 to-lime-500/5" />
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <StaggerChildren>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
            {stats.map((stat, index) => (
              <StaggerItem key={index}>
                <ScaleIn>
                  <div className="text-center">
                    <stat.icon className="w-8 h-8 text-lime-400 mx-auto mb-4" />
                    <div className="text-4xl sm:text-5xl font-bold font-display gradient-text mb-2">
                      {stat.value}
                    </div>
                    <div className="text-muted-foreground font-light">{stat.label}</div>
                  </div>
                </ScaleIn>
              </StaggerItem>
            ))}
          </div>
        </StaggerChildren>
      </div>
    </section>
  )
}

function HowItWorksSection() {
  const steps = [
    { step: "01", title: "Create Account", description: "Sign up in seconds with just your email. No credit card required to get started." },
    { step: "02", title: "Start a Meeting", description: "Create an instant meeting or schedule one for later with a single click." },
    { step: "03", title: "Invite People", description: "Share the meeting link or ID with anyone. They can join from any device instantly." },
    { step: "04", title: "Collaborate", description: "Use video, chat, whiteboard, and screen sharing to work together effectively." }
  ]

  return (
    <section id="how-it-works" className="py-32 relative">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom,_var(--tw-gradient-stops))] from-emerald-500/5 via-transparent to-transparent" />
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <FadeIn>
          <div className="text-center mb-20">
            <h2 className="text-4xl sm:text-5xl font-bold font-display mb-6">
              How it <span className="gradient-text">works</span>
            </h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto font-light">
              Get started in minutes with our simple setup process
            </p>
          </div>
        </FadeIn>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {steps.map((step, index) => (
            <FadeIn key={index} delay={index * 0.2}>
              <div className="text-center group">
                <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-lime-500/20 to-emerald-500/20 flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform duration-300 border border-lime-500/10">
                  <span className="text-3xl font-bold font-display gradient-text">{step.step}</span>
                </div>
                <h3 className="text-xl font-semibold font-display mb-3">{step.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{step.description}</p>
              </div>
            </FadeIn>
          ))}
        </div>
      </div>
    </section>
  )
}

const faqs = [
  {
    question: "How many participants can join a meeting?",
    answer: "Our free plan supports up to 10 participants, while the Professional plan supports up to 100. Enterprise plans offer unlimited participants with advanced features."
  },
  {
    question: "Is FreshConnect secure?",
    answer: "Absolutely! We use end-to-end encryption for all meetings. Additional security features include waiting rooms, meeting passwords, host controls, and SOC 2 compliance."
  },
  {
    question: "Can I record meetings?",
    answer: "Yes! Meeting recording is available on Professional and Enterprise plans. Recordings are stored securely in the cloud with AI-powered transcription."
  },
  {
    question: "Do I need to install anything?",
    answer: "No installation required! FreshConnect works directly in your browser. We also offer desktop and mobile apps for the best experience."
  },
  {
    question: "Can I integrate with other tools?",
    answer: "Yes, we offer integrations with popular tools like Slack, Google Calendar, Microsoft Teams, and more. Enterprise plans include API access for custom integrations."
  }
]

function FAQSection() {
  const [openIndex, setOpenIndex] = useState(null)

  return (
    <section id="faq" className="py-32 relative">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-lime-500/5 via-transparent to-transparent" />
      <div className="relative z-10 max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <FadeIn>
          <div className="text-center mb-20">
            <h2 className="text-4xl sm:text-5xl font-bold font-display mb-6">
              Frequently asked <span className="gradient-text">questions</span>
            </h2>
            <p className="text-lg text-muted-foreground font-light">
              Everything you need to know about FreshConnect
            </p>
          </div>
        </FadeIn>

        <div className="space-y-4">
          {faqs.map((faq, index) => (
            <FadeIn key={index} delay={index * 0.1}>
              <motion.div whileHover={{ scale: 1.01 }} transition={{ duration: 0.2 }}>
                <Card 
                  className="cursor-pointer glass-card hover-glow transition-all duration-300"
                  onClick={() => setOpenIndex(openIndex === index ? null : index)}
                >
                  <CardHeader className="cursor-pointer">
                    <div className="flex justify-between items-center">
                      <CardTitle className="text-lg font-display">{faq.question}</CardTitle>
                      <motion.div animate={{ rotate: openIndex === index ? 45 : 0 }} transition={{ duration: 0.3 }}>
                        <ChevronRight className="w-5 h-5 text-lime-400" />
                      </motion.div>
                    </div>
                  </CardHeader>
                  <motion.div
                    initial={false}
                    animate={{ height: openIndex === index ? 'auto' : 0, opacity: openIndex === index ? 1 : 0 }}
                    transition={{ duration: 0.3 }}
                    className="overflow-hidden"
                  >
                    <CardContent>
                      <p className="text-muted-foreground leading-relaxed">{faq.answer}</p>
                    </CardContent>
                  </motion.div>
                </Card>
              </motion.div>
            </FadeIn>
          ))}
        </div>
      </div>
    </section>
  )
}

function CTASection() {
  return (
    <section className="py-32 relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-r from-lime-500 to-emerald-600 opacity-90" />
      <motion.div
        animate={{ scale: [1, 1.1, 1], rotate: [0, 5, 0] }}
        transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
        className="absolute -top-1/2 -right-1/2 w-[800px] h-[800px] bg-white/10 rounded-full blur-3xl"
      />
      <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <FadeIn>
          <h2 className="text-4xl sm:text-5xl font-bold font-display text-black mb-6">
            Ready to grow together?
          </h2>
          <p className="text-xl text-black/80 mb-10 font-light max-w-2xl mx-auto">
            Join millions of users who trust FreshConnect for their meetings. Start your journey today.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/register">
              <Button size="lg" variant="secondary" className="text-lg px-10 py-6 shadow-xl bg-black text-lime-400 hover:bg-black/90">
                Start for Free
                <ArrowRight className="ml-2 w-5 h-5" />
              </Button>
            </Link>
            <Button size="lg" variant="outline" className="text-lg px-10 py-6 border-2 border-black/30 text-black hover:bg-black/10">
              Contact Sales
            </Button>
          </div>
        </FadeIn>
      </div>
    </section>
  )
}

function Footer() {
  return (
    <footer className="bg-card border-t border-white/5 py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8">
          <div className="lg:col-span-2">
            <Link to="/" className="flex items-center space-x-3 mb-4">
              <div className="w-10 h-10 bg-gradient-to-br from-lime-400 to-emerald-500 rounded-xl flex items-center justify-center">
                <Leaf className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-bold font-display">
                <span className="gradient-text">Fresh</span>
                <span className="text-foreground">Connect</span>
              </span>
            </Link>
            <p className="text-muted-foreground text-sm leading-relaxed max-w-sm">
              Making video communication fresh, secure, and enjoyable for everyone, everywhere.
            </p>
          </div>
          
          <div>
            <h4 className="font-display font-semibold mb-4 text-sm uppercase tracking-wider text-foreground">Product</h4>
            <ul className="space-y-3">
              {['Features', 'Pricing', 'Security', 'Updates', 'API'].map((item) => (
                <li key={item}><a href="#" className="text-sm text-muted-foreground hover:text-lime-400 transition-colors">{item}</a></li>
              ))}
            </ul>
          </div>
          
          <div>
            <h4 className="font-display font-semibold mb-4 text-sm uppercase tracking-wider text-foreground">Company</h4>
            <ul className="space-y-3">
              {['About', 'Careers', 'Blog', 'Press', 'Contact'].map((item) => (
                <li key={item}><a href="#" className="text-sm text-muted-foreground hover:text-lime-400 transition-colors">{item}</a></li>
              ))}
            </ul>
          </div>
          
          <div>
            <h4 className="font-display font-semibold mb-4 text-sm uppercase tracking-wider text-foreground">Legal</h4>
            <ul className="space-y-3">
              {['Privacy Policy', 'Terms of Service', 'Cookie Policy', 'GDPR', 'CCPA'].map((item) => (
                <li key={item}><a href="#" className="text-sm text-muted-foreground hover:text-lime-400 transition-colors">{item}</a></li>
              ))}
            </ul>
          </div>
        </div>
        
        <div className="border-t border-white/5 mt-12 pt-8 flex flex-col sm:flex-row justify-between items-center gap-4">
          <p className="text-sm text-muted-foreground">
            &copy; {new Date().getFullYear()} FreshConnect. All rights reserved.
          </p>
          <div className="flex items-center space-x-6">
            {['Twitter', 'LinkedIn', 'GitHub', 'YouTube'].map((social) => (
              <a key={social} href="#" className="text-sm text-muted-foreground hover:text-lime-400 transition-colors">{social}</a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  )
}

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <HeroSection />
      <FeaturesSection />
      <StatsSection />
      <HowItWorksSection />
      <FAQSection />
      <CTASection />
      <Footer />
    </div>
  )
}