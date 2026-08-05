export const profile = {
  name: "V. S. ABHISHEK",
  role: "Cybersecurity Analyst",
  taglines: [
    "SOC Operations",
    "Cloud Security",
    "Penetration Testing",
    "Security Automation",
  ],
  phone: "+91 9392747366",
  email: "2200031363cseh@gmail.com",
  summary:
    "Results-driven Cybersecurity Professional and B.Tech CSE graduate (KL University, 2026 — CGPA 9.15) with hands-on expertise in SOC Operations, Vulnerability Assessment, Penetration Testing, Cloud Security and Security Automation. CEHv12 and AWS Certified Cloud Practitioner, currently completing an advanced 8-month Fullstack Cloud Security program covering SIEM, Incident Response and DevSecOps.",
  stats: [
    { label: "CGPA", value: "9.15" },
    { label: "Certifications", value: "04+" },
    { label: "Lab Tools", value: "300+" },
    { label: "Projects", value: "03" },
  ],
  certifications: [
    { name: "Certified Ethical Hacker (CEHv12)", issuer: "EC-Council", date: "Feb 2025", status: "Certified" },
    { name: "Certified Cybersecurity Educator Professional (CCEP)", issuer: "CCEP", date: "Nov 2025", status: "Certified" },
    { name: "AWS Certified Cloud Practitioner (CLF-C01)", issuer: "Amazon Web Services", date: "2024", status: "Certified" },
    { name: "Certified Network Security Practitioner (CNSP)", issuer: "SecOps Group", date: "Nov 2025", status: "Certified" },
    { name: "CEHv13 Practical", issuer: "EC-Council", date: "Aug 2026", status: "Certified" },
    { name: "Certified Penetration Testing Professional (CPENT)", issuer: "EC-Council", date: "2026", status: "In Progress" },
    { name: "CCNA", issuer: "Cisco", date: "Preparing", status: "In Progress" },
  ],
  skills: [
    {
      title: "Network Security",
      items: ["TCP/IP", "DNS", "DHCP", "NAT", "VLANs", "VPN", "Firewall Admin", "IDS/IPS", "Packet Analysis", "Network Segmentation", "Zero Trust", "ACL", "Wireshark"],
    },
    {
      title: "Ethical Hacking",
      items: ["OWASP Top 10", "Recon & OSINT", "Enumeration", "Vulnerability Scanning", "Exploit Development", "Privilege Escalation", "Web App & API Security", "Buffer Overflow", "CVSS Scoring"],
    },
    {
      title: "Pen Testing Tools",
      items: ["Nmap", "Metasploit", "Burp Suite", "Nessus", "OWASP ZAP", "Hydra", "Nikto", "Hashcat", "John the Ripper", "Aircrack-ng", "Responder", "Kali Linux"],
    },
    {
      title: "SOC & Incident Response",
      items: ["SIEM Operations", "Log Analysis", "Alert Triage", "Threat Hunting", "Threat Intel", "MITRE ATT&CK", "Incident Response", "Malware Analysis", "Phishing Analysis", "Ransomware Investigation"],
    },
    {
      title: "SIEM Platforms",
      items: ["Splunk Enterprise Security", "IBM QRadar", "Microsoft Sentinel", "Wazuh"],
    },
    {
      title: "Cloud Security",
      items: ["AWS GuardDuty", "AWS Security Hub", "Microsoft Sentinel", "Wiz", "IAM", "Security Groups", "Cloud Compliance Auditing"],
    },
    {
      title: "Cloud & DevSecOps",
      items: ["AWS EC2/S3/VPC/IAM", "CloudWatch", "Azure VMs", "Azure AD", "Azure Monitor", "Git", "GitHub"],
    },
    {
      title: "Programming",
      items: ["Python", "Security Automation", "ML Threat Detection", "TensorFlow", "JavaScript", "C", "Flask", "React", "Node.js", "MySQL"],
    },
  ],
  projects: [
    {
      id: "01",
      name: "GHOST",
      subtitle: "AI-Powered Cybersecurity Assistant (Terminal-Based)",
      stack: ["Python", "AI Agents", "Recon Automation", "Bug Bounty Tooling", "CVE Analysis"],
      points: [
        "Terminal-based AI cybersecurity assistant that streamlines security assessments and bug bounty workflows through automated reconnaissance and analysis.",
        "Passive reconnaissance, technology fingerprinting, DNS & SSL/TLS analysis, security header analysis and misconfiguration detection.",
        "CVE lookups, JavaScript endpoint & secret analysis, hash identification/decoding (Base64, JWT, URL, Hex) to accelerate vulnerability triage.",
        "Automated recon workflows and bug bounty report generation, strictly separating passive recon from active testing within authorized scopes.",
      ],
    },
    {
      id: "02",
      name: "CyberLock",
      subtitle: "Web-Based Cybersecurity Simulation & Threat Awareness Platform",
      stack: ["React", "TypeScript", "OWASP Top 10", "Web Security", "SOC Fundamentals"],
      points: [
        "React/TypeScript simulation app demonstrating OWASP Top 10 attack techniques alongside defensive countermeasures.",
        "Phishing awareness simulation illustrating credential compromise risk and user behaviour impact, aligned to SOC analyst training objectives.",
        "Security findings categorised by OWASP vulnerability class for structured threat identification and attack behaviour analysis.",
      ],
    },
    {
      id: "03",
      name: "RFP Analyzer",
      subtitle: "AI-Powered Document Intelligence Tool — Hackathon @ Consultadd",
      stack: ["Python", "Flask", "Ollama", "NLP", "LLM", "Compliance Analysis"],
      points: [
        "NLP-driven web application using Flask and Ollama LLM to parse RFP documents, extracting security, compliance and eligibility data.",
        "Interactive LLM chatbot for real-time document querying with automated detection of risk clauses and regulatory requirements.",
        "Delivered an end-to-end production solution under hackathon constraints, demonstrating applied AI tooling for security use cases.",
      ],
    },
  ],
  training: {
    title: "Fullstack Cloud Security & Cybersecurity — Advanced Program 2026",
    org: "Networkers Home | Instructor-Led + Enterprise Lab (8 Months)",
    modules: [
      { code: "M1–M2", name: "Networking & Linux", detail: "IP subnetting, VLANs, routing (OSPF, EIGRP), firewall & VPN setup, IDS/IPS, Linux admin, UFW/iptables, Ansible automation." },
      { code: "M3–M4", name: "Ethical Hacking & Pen Testing", detail: "OSINT, OWASP Top 10, Metasploit, Burp Suite Pro, Wi-Fi attacks, Red vs Blue exercises, CVSS reporting." },
      { code: "M5–M6", name: "Cloud Core & Security", detail: "AWS/Azure architecture; GuardDuty, Security Hub, CloudTrail, Azure Defender, Sentinel, Prisma Cloud, Wiz, IAM least-privilege." },
      { code: "M7", name: "SOC Automation", detail: "Splunk ES & QRadar; MITRE ATT&CK threat hunting; YARA/Sigma rules; XSOAR playbooks; phishing & ransomware runbooks." },
      { code: "M8", name: "Capstone", detail: "Docker/Kubernetes security, CrowdStrike EDR, Zero Trust, ML-based threat detection (Python/TensorFlow), full-cycle IR simulation." },
    ],
  },
  experience: [
    {
      role: "Salesforce Developer Intern",
      org: "Tech Mahindra | India",
      period: "2024",
      points: [
        "Customized Salesforce CRM objects, fields, page layouts, validation rules, workflows and automation aligned to enterprise requirements.",
        "Performed data management, defect resolution and testing; collaborated with cross-functional teams across the delivery lifecycle.",
        "Gained enterprise-grade exposure to structured delivery, agile coordination and system integration in a global IT services environment.",
      ],
    },
  ],
  education: {
    degree: "B.Tech — Computer Science & Engineering",
    school: "KL University, Guntur, Andhra Pradesh",
    period: "Aug 2022 – May 2026",
    cgpa: "9.15 / 10",
    points: [
      "Relevant coursework: Network Security, Cryptography, Operating Systems, Cloud Computing, DSA, Machine Learning.",
      "Active in cybersecurity CTF challenges, security research and lab exercises aligned with CEH and SOC analyst frameworks.",
    ],
  },
  targets: ["Cybersecurity Analyst", "SOC Analyst L1/L2", "Cloud Security Analyst", "Junior Penetration Tester"],
};
