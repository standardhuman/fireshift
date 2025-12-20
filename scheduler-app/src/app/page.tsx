'use client';

import Link from "next/link";
import { motion } from "framer-motion";
import { Calendar, Users, Clock, ChartBar, Shield, Zap } from "lucide-react";

export default function HomePage() {
  const features = [
    {
      icon: <Users className="w-6 h-6" />,
      title: "Team Management",
      description: "Easily manage shift leads and their requirements"
    },
    {
      icon: <Calendar className="w-6 h-6" />,
      title: "Smart Scheduling",
      description: "AI-powered scheduling that maximizes satisfaction"
    },
    {
      icon: <Clock className="w-6 h-6" />,
      title: "Real-time Updates",
      description: "Instant notifications and schedule changes"
    },
    {
      icon: <ChartBar className="w-6 h-6" />,
      title: "Analytics",
      description: "Comprehensive reports and insights"
    },
    {
      icon: <Shield className="w-6 h-6" />,
      title: "Secure",
      description: "Enterprise-grade security for your data"
    },
    {
      icon: <Zap className="w-6 h-6" />,
      title: "Fast",
      description: "Lightning-fast performance at any scale"
    }
  ];

  const stats = [
    { value: "98%", label: "Satisfaction Rate" },
    { value: "50+", label: "Active Teams" },
    { value: "1000+", label: "Shifts Scheduled" },
    { value: "24/7", label: "Support" }
  ];

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-orange-50 via-amber-50 to-yellow-50">
        {/* Animated Background */}
        <div className="absolute inset-0">
          <div className="absolute inset-0">
            {[...Array(3)].map((_, i) => (
              <motion.div
                key={i}
                className="absolute rounded-full mix-blend-multiply filter blur-xl opacity-70"
                style={{
                  background: i === 0 ? '#f97316' : i === 1 ? '#dc2626' : '#fbbf24',
                  width: '40rem',
                  height: '40rem',
                }}
                animate={{
                  x: [0, 100, 0],
                  y: [0, -100, 0],
                }}
                transition={{
                  duration: 20 + i * 5,
                  repeat: Infinity,
                  ease: "linear"
                }}
                initial={{
                  left: `${i * 30}%`,
                  top: `${i * 20}%`,
                }}
              />
            ))}
          </div>
        </div>

        <div className="relative container mx-auto px-6 py-24 lg:py-32">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="text-center max-w-4xl mx-auto"
          >
            <h1 className="text-5xl lg:text-7xl font-bold mb-6">
              <span className="gradient-text">FireShift</span>
            </h1>
            <p className="text-xl lg:text-2xl text-gray-600 mb-8 leading-relaxed">
              The modern shift scheduling platform that puts your team first.
              Create fair schedules in minutes, not hours.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <Link href="/shifts" className="btn btn-primary text-lg px-8 py-4">
                Get Started
              </Link>
              <Link href="/login" className="btn btn-ghost text-lg px-8 py-4 border-2 border-gray-300">
                Sign In
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-16 bg-white/50 backdrop-blur-sm">
        <div className="container mx-auto px-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
            {stats.map((stat, index) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                className="text-center"
              >
                <div className="text-4xl lg:text-5xl font-bold gradient-text mb-2">
                  {stat.value}
                </div>
                <div className="text-gray-600">{stat.label}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20">
        <div className="container mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl lg:text-5xl font-bold mb-4">
              Everything you need for <span className="gradient-text">perfect scheduling</span>
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              FireShift provides all the tools you need to create, manage, and optimize
              shift schedules for your team.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                className="card-glass group"
              >
                <div className="flex items-center mb-4">
                  <div className="p-3 rounded-lg bg-gradient-to-br from-orange-500 to-red-600 text-white mr-4 group-hover:scale-110 transition-transform">
                    {feature.icon}
                  </div>
                  <h3 className="text-xl font-semibold">{feature.title}</h3>
                </div>
                <p className="text-gray-600">{feature.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-orange-600 to-red-600 opacity-90"></div>
        <div className="relative container mx-auto px-6 text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8 }}
          >
            <h2 className="text-4xl lg:text-5xl font-bold text-white mb-6">
              Ready to transform your scheduling?
            </h2>
            <p className="text-xl text-white/90 mb-8 max-w-2xl mx-auto">
              Join thousands of teams who&apos;ve already made the switch to smarter scheduling.
            </p>
            <Link
              href="/login"
              className="inline-block bg-white text-orange-600 px-8 py-4 rounded-lg font-semibold text-lg hover:bg-orange-50 transition-colors"
            >
              Start Free Trial
            </Link>
          </motion.div>
        </div>
      </section>
    </div>
  );
}