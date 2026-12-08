# Part 1

I love AI. The number of tools it brings and how helpful it is are amazing, and it gives people the chance to make things they couldn't make before. The most important thing to me is that it's regulated correctly.

Using AI for the HTML and CSS went fast. I gave it my sketch, my design system and the assignment requirements, and the first version already matched my layout at both 400px and 1200px. Later I asked it to also change the CSS to make the farm fill the whole screen, and add the barn-shaped Enter button. Compared to the midterm, I had to go back and forth a lot more to remind myself which classes to use and where each div went, because I didn't write those lines myself. However, it gave me a lot of time to focus on iteraiting on the JS script.

# Part 2

Most of the frustration comes from a requestAnimationFrame game loop that keeps animals wandering and bouncing off the pen walls, so you're always chasing a moving target. Dragging uses pointer events, with one listener on the pen (event delegation) so new babies work automatically. Every animal is stored as an object with its digit, position and age, and the code just updates those numbers and moves the emoji to match. Writing JS on HTML I didn't write was easier than I expected, because the CSS already had classes like .baby, .dragging and .breeding ready to toggle. While testing, I realized some starting pens made certain digits impossible to breed. If every starting animal was even, you could never make an odd number. So I made sure every pen starts with at least one 1, 3, 7 or 9, since adding any of those to itself eventually reaches every digit. One unexpected solution was dragging an animal back out of a slot. Instead of moving the original, the script creates a new animal under the mouse that's already being dragged. There is probably a better way to do it, but I thought it worked out nicely. 

# Broader and Future Use

I already have a portfolio site, and I'm rebuilding it in React with Vite. I also took an advanced web app design class this semester, so I learned a lot about how to build web apps specifically. I've used AI to help build it, but I always make the design choices myself. I have multiple sketches of how I want the site to look and feel, and AI helps me turn those sketches into working code.
