// Public page text. Phase 3 moves this to Firestore so it can be edited on the site.
export const site = {
  name: 'Curious Innovator of TN',
  tagline: 'Electrical & Electronics Engineering student at GCT Coimbatore building embedded systems, robotics prototypes, and full-stack web tools.',
  summary: 'I work at the intersection of hardware and software—designing microcontroller-based rovers, simulating power systems, and shipping practical full-stack web applications.',
  about: [
    'I’m Ashwin VJ, a third-year B.E. Electrical and Electronics Engineering student at Government College of Technology (GCT), Coimbatore. I work at the intersection of hardware and software—designing microcontroller-based rovers, simulating power systems, and shipping practical full-stack web applications.',
    'My work started with a hands-on curiosity for how machines, circuits, and software fit together. At GCT Coimbatore, I serve as Class Treasurer for the EEE cohort and actively build with the IEEE Robotics Squad, the Centaurus Aerospace Society (CAS) Cosmos Squad, and the Cyber Physical System Collectives (CPSC).',
    'Beyond the lab, I completed a 16-day industrial training internship at Mettur Thermal Power Station-II (1×600 MW, TNPGCL), where I gained exposure across Technical Services, Electrical Maintenance, Control & Instrumentation, Boiler Maintenance, and Coal & Ash Handling Plants. I have also completed workshops on Launch Vehicles and CubeSat systems at IIST Trivandrum and competed in events including the Smart India Hackathon (SIH), NASA International Space Apps Challenge, and Comenzar.',
    'Whether I am tuning an ESP32 rover controller, modeling a battery pack in MATLAB/Simulink, or deploying a Next.js and Firebase web app, my focus is simple: build reliable, practical engineering solutions from first principles.',
  ],
  // Feeds on the Home page. An empty value hides that feed.
  githubUser: 'vj-ashwin',
  youtubeChannel: 'UCjUb2LTN4XrBfjRFd4WNGIg',
  links: [
    { label: 'GitHub', url: 'https://github.com/vj-ashwin/' },
    { label: 'LinkedIn', url: 'https://www.linkedin.com/in/ashwin-v-j-66b2a7329' },
    { label: 'YouTube', url: 'https://www.youtube.com/@curious-innovator-of-TN' },
    { label: 'Instagram', url: 'https://www.instagram.com/braino_tech_vj/' },
    { label: 'Facebook', url: 'https://www.facebook.com/profile.php?id=61557375492201' },
    { label: 'X', url: 'https://x.com/Ashwininovation' },
  ],
}

// { id, title, description, tags: [], links: [{ label, url }] }
export const projects = [
  {
    id: 'present-ppt',
    title: 'Present_PPT',
    description: 'Full-stack AI presentation generator and in-browser slide editor with academic themes, Mermaid diagrams, and PPTX export.',
    tags: ['Next.js', 'TypeScript', 'Firebase', 'Supabase Storage', 'Gemini API'],
    links: [{ label: 'Live demo', url: 'https://present-ppt.vercel.app/' }],
  },
  {
    id: 'good-treasurer',
    title: 'The Good Treasurer',
    description: 'Trip expense tracker: record who paid, split costs between people, and view reports.',
    tags: [],
    links: [{ label: 'Live demo', url: 'https://the-good-treasurer.netlify.app/signin' }],
  },
  {
    id: 'article-hub',
    title: 'Article Hub',
    description: 'An engineering knowledge network for publishing and searching articles, with likes and comments.',
    tags: [],
    links: [{ label: 'Live demo', url: 'https://ashwinvj7isro.pythonanywhere.com/' }],
  },
  {
    id: 'this-website',
    title: 'This website',
    description: 'My personal portfolio and dashboard.',
    tags: ['React', 'Vite', 'Firebase'],
    // Feeds on the Home page. An empty value hides that feed.
  githubUser: 'vj-ashwin',
  youtubeChannel: 'UCjUb2LTN4XrBfjRFd4WNGIg',
  links: [
      { label: 'Live site', url: 'https://curious-innovator-of-tn.vercel.app/' },
      { label: 'Source', url: 'https://github.com/vj-ashwin/Curious-Innovator-of-TN' },
    ],
  },
]

// { id, name, version, platform, size, checksum, url }
export const apps = []
