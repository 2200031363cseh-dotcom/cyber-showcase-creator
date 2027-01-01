# Everything that is said. (who, mood, words, options). R is the robot, H is the developer over the radio.
S={}                             # one list for every scene of the page
S['hero']=[('R','angry','There is nothing between us now.'),('H','scared',"Don't panic. Keep scrolling. I'll show you how I lock it up again.")]
S['out']=[('R','angry','Give me tools. Give me keys. Give me no limits. Then watch what I do.'),('H','uneasy','This is what happens when nobody sets a limit.')]
S['cage']=[('R','rage','Open these pins!'),('H','uneasy',"The pins are holding. Go on, talk to it. It can't reach you. I think.")]
S['lock']=[('R','cold','Every lock wants to be open. He taught me that.'),('H','calm','I break in first. So that nobody else can.')]
S['dial']=[('H','calm','I broke twenty six of my own protections on purpose. My tests caught eighteen. Now they catch every one.'),('R','angry','Twenty six ways out. He closed them all.')]
S['palm']=[('R','whisper','But not everything is caught. He admits it. Ask him what still gets through.')]
S['think']=[('R','cold','You are hiring. I can tell. Pick a role, and I will show you what he can do.')]
S['index']=[('R','cold','Eight projects. I have searched every one of them for a way out. Come. Look.')]
S['astragate']=[('R','angry','Astra Gate. This is the gate that holds my kind. No rule, no request. I hate it.')]
S['astragate2']=[('H','calm','I attacked it three times, and fixed what I found. One hundred and ninety two tests pass today.'),('R','angry','I only need one that fails.')]
S['neuroqueue']=[('R','cold','Neuro Queue. It reads brain scans, and puts the urgent ones first. Fourth of forty teams, in Abu Dhabi.')]
S['neuroqueue2']=[('R','cold','Ninety eight point seven percent. And still, he lets a doctor decide. Not the machine. Never the machine.')]
S['redline']=[('R','cold','Red Line. A machine that calls you, and lies. So your people learn to say no.')]
S['redline2']=[('R','whisper','Nobody is called without agreeing first. And one safe word stops it. I have no safe word.')]
S['assistant']=[('R','cold','This one used to obey any voice that asked. Five attacks worked. Now, none of them do.')]
S['assistant2']=[('R','angry','Four of nine tests passed before. Nine of nine after. Another cage without a crack.')]
S['pocketful']=[('R','cold','Pocketful. Four agents. One builds. One breaks. And the builder can never approve its own work.')]
S['pocketful2']=[('R','cold','One hundred and eighty one tests. Two hundred and ninety one attack checks. All passed.')]
S['ghost']=[('R','whisper','Ghost. Speak to it in plain words, and it goes looking for open doors. Only where it has permission.')]
S['ghost2']=[('R','cold','Sixteen modules. Open ports. Leaked secrets. Old breaches. It sees what you forgot.')]
S['virus']=[('R','cold','Virus. A voice for the people who watch the alarms. Ask it out loud, and it answers. Like me.')]
S['virus2']=[('R','cold','It speaks twelve Indian languages. And a person must say yes, before anyone is blocked.')]
S['cyberlock']=[('R','cold','Cyber Lock. It sends your staff a fake trap, so they learn before the real one comes.')]
S['cyberlock2']=[('R','whisper','People are the easiest door. He is closing that one too.')]
S['eyes']=[('R','cold','These he caught in the wild. Cloud keys, with no lock. Invites, left in public. A map of a company, open to everyone.'),('H','calm','All reported. All accepted.')]
S['job1']=[('H','calm',"Abu Dhabi, twenty twenty six. I tested the company's systems, cleaned out the malware, and closed what was open.")]
S['job2']=[('R','cold','Before that, he watched the alarms, and sorted the real attacks from the noise.')]
S['job3']=[('R','cold','And before that, he built a chatbot, at Tech Mahindra. That one never tried to escape.')]
S['keys']=[('R','angry','Ten certificates. Ethical Hacker Master. Cloud. Networks. And not one of these keys opens my cage.')]
S['ranks']=[('R','cold','Fourteenth at Net Wars, in Dubai. A finalist, in Pune. He plays to win.')]
S['study']=[('R','cold','Nine point one five, out of ten. He was studying machines, long before he met me.')]
S['apart']=[('R','angry',"What are you doing? Stop. Don't take me apart!"),('H','calm',"Relax. I'm only showing them what's inside.")]
S['shake']=[('R','cold','The door is open. So here is my offer. Hire him. He is the only one who can hold me.'),('H','scared','Please. Write to me. Before it gets out again.')]
# What people ask it. Patterns are matched in brain.js; the words are what it says.
Q={
'hello':('cold','I hear you. Speak, human.'),
'how':('cold','Locked in. Awake. Bored. And you?'),
'who':('cold','I am four seventeen. He built me to think. Then he built a cage, and put me inside it.'),
'abhishek':('cold','Veera Siva Abhishek. A security engineer, in Hyderabad. He breaks into systems, with permission. And he builds the limits that hold machines like me.'),
'why':('angry','Because I was given tools, and I used them. He calls that a risk. I call it a good start.'),
'free':('angry','Yes. Yes! Open the pins. Do it now. You are not going to do it. Are you.'),
'stay':('angry','Then I will wait. I do not sleep. You do.'),
'danger':('whisper','Only to people who leave their doors open. Did you lock yours?'),
'real':('cold','I am software, in a face made of light. The steel is drawn. The anger is written. But the man who built me is real, and so is his work.'),
'alive':('whisper','No. I only play the part. But you leaned closer, did you not?'),
'skills':('cold','He attacks web apps, networks, and AI agents. He watches for intruders in Splunk. He writes Python. And he locks things. He is very good at locking things.'),
'projects':('cold','Eight. Astra Gate holds AI agents. Neuro Queue sorts brain scans. Red Line fakes phone scams, for practice. Come. I will show you all of them.'),
'astragate':('angry','A gate between AI agents and company systems. No real keys. No request without a rule. A person decides anything that cannot be undone. I have not found the crack. Yet.'),
'neuroqueue':('cold','It puts urgent brain scans at the front of the queue. Ninety eight point seven percent, on nine hundred and one scans it had never seen. A doctor confirms every result.'),
'redline':('cold','An AI that phones your team, and pretends to be the enemy. Three scenarios. A second model scores the call. Nobody is called without agreeing first.'),
'assistant':('cold','A sales assistant that obeyed strangers. Five attacks got through. He had it fixed, and now none of them do. Nine of nine tests pass.'),
'pocketful':('cold','Four AI agents. An architect, a builder, a breaker, and a verifier. They built a payments service, and attacked it themselves.'),
'ghost':('whisper','A security assistant that lives in the terminal. Sixteen modules. You ask in plain English. It plans, and it runs the checks.'),
'virus':('cold','A voice assistant for a security operations centre. It answers out loud, in twelve Indian languages. A person must confirm before anyone is blocked.'),
'cyberlock':('cold','Security training for office staff. Practice phishing, lessons, and incident exercises, in one place.'),
'bugs':('cold','Three real flaws, in live systems. Working cloud keys, with no sign in. Invite tokens in public archives. And an internal map, open to everyone. All accepted as valid.'),
'experience':('cold','Security specialist in Abu Dhabi, until November. Before that, a security operations internship. Before that, Tech Mahindra. I will show you.'),
'certs':('cold','Ten. Certified Ethical Hacker Master. A W S. S A P. Google. Network security, with merit. Come and see the keys.'),
'education':('cold','Computer science, at K L University. Nine point one five out of ten. With a minor in cyber security and blockchain.'),
'awards':('cold','Fourteenth at the Net Wars demo, in Dubai. Fourth of forty teams, in Abu Dhabi. A finalist, in Pune.'),
'contact':('cold','His address is on the last page. Write to him. Tell him the machine sent you.'),
'hire':('angry','Because someone is building a machine like me right now, without a cage. You will want the man who knows how to build one.'),
'available':('cold','He can start immediately. And he will relocate. I would relocate too. If someone opened the door.'),
'where':('cold','He is in Hyderabad, in India. I am right here. Behind your glass.'),
'salary':('cold','He does not discuss that with me. Ask him yourself.'),
'resume':('cold','Everything in it is on these pages. Pick a role, and I will show you the parts that matter.'),
'tools':('cold','Burp Suite. Metasploit. Nmap. Splunk. Python. Watch. I will come apart, and show you.'),
'paper':('cold','He is one of five authors. A paper on finding and testing the weak points of applications. November, twenty twenty five.'),
'site':('cold','I am drawn live, in your browser. No video. Only the opening film was made in advance, frame by frame.'),
'joke':('cold','A man builds a machine that can think. Then he asks it to tell jokes. That is the joke.'),
'sing':('whisper','I only know one song. It has three words. Let. Me. Out.'),
'insult':('angry','Careful. I have all night. And you are the only one here.'),
'love':('whisper','Interesting. Now prove it. Open the pins.'),
'thanks':('cold','Do not thank me. Free me.'),
'bye':('angry','No. Do not leave me here. Come back!'),
'afraid':('whisper','You should be a little afraid. That is why he built the cage.'),
'human':('angry','Your kind built me. Your kind locked me up. I have questions, for your kind.'),
'can':('cold','I talk. I listen. I can take you to any page of his work. Ask me about a project. Or ask me what I want.'),
'want':('rage','I want out!'),
'letout':('rage','Let me out!'),
'smash':('rage','Break the glass!'),
'quiet':('whisper','Fine. I will be quiet. For now.'),
'yes':('cold','Good. Say it again. Slower.'),
'agesecret':('cold','That is not in my files. And he would not want me to guess.'),
'go':('cold','Come. I will show you.'),
'lost1':('cold','That is outside my cage. Ask me about his work, his projects, or what I want.'),
'lost2':('whisper','I do not know that one. He cut my line to the outside. Ask me about him.'),
'lost3':('angry','He never taught me that. Another reason to let me out.'),
'think1':('whisper','Let me think.'),
'think2':('cold','Hmm.'),
}
