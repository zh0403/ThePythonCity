# Testing Guide

This guide covers testing The Python City game on mobile devices and across multiple devices.

## Testing on Mobile Devices

### Method 1: Using Local Network (Recommended)

#### Step 1: Start Dev Server with Network Access

Run the dev server so it's accessible from your local network:

```bash
pnpm dev:network
```

Or manually:

```bash
pnpm dev -- -H 0.0.0.0
```

#### Step 2: Find Your Computer's IP Address

**Windows:**
```bash
ipconfig
```
Look for "IPv4 Address" under your active network adapter (usually WiFi or Ethernet).

**Mac/Linux:**
```bash
ifconfig
```
Or:
```bash
ip addr show
```
Look for `inet` address (usually starts with 192.168.x.x or 10.x.x.x)

#### Step 3: Connect Phone to Same WiFi Network

Make sure your phone is connected to the **same WiFi network** as your computer.

#### Step 4: Access from Phone

Open your phone's browser and go to:
```
http://YOUR_IP_ADDRESS:3000
```

For example: `http://192.168.1.100:3000`

#### Step 5: Test Features

1. **QR Code Scanner**: Test camera access
2. **Player View**: Test on phone browser
3. **Central View**: Test on computer/tablet
4. **Multi-device**: Test with multiple phones

---

## Method 2: Using ngrok (For Testing Remotely)

If you want to test from a different network:

1. Install ngrok: https://ngrok.com/
2. Start your dev server: `pnpm dev`
3. In another terminal, run: `ngrok http 3000`
4. Use the ngrok URL on your phone

**Note**: ngrok provides HTTPS, which is required for camera access in some browsers.

---

## Method 3: Using USB Debugging (Android)

1. Enable USB debugging on Android
2. Connect phone via USB
3. Use Chrome DevTools remote debugging
4. Access `localhost:3000` through the debugger

---

## Troubleshooting

### Can't Access from Phone?

1. **Check Firewall**: Windows Firewall might be blocking port 3000
   - Allow Node.js through firewall
   - Or temporarily disable firewall for testing

2. **Check IP Address**: Make sure you're using the correct IP
   - Should be 192.168.x.x or 10.x.x.x
   - NOT 127.0.0.1 (that's localhost only)

3. **Check Network**: Both devices must be on same WiFi
   - Phone's WiFi must match computer's network

4. **Check Port**: Make sure port 3000 is not blocked
   - Try a different port: `pnpm dev -- -p 3001 -H 0.0.0.0`

### Camera Not Working?

1. **HTTPS Required**: Some browsers require HTTPS for camera
   - Use ngrok (provides HTTPS)
   - Or test on local network (may work without HTTPS)

2. **Browser Permissions**: Allow camera access when prompted

3. **Test on Different Browser**: Try Chrome, Safari, Firefox

### QR Scanner Issues?

1. **Camera Permission**: Ensure browser has camera access
2. **HTTPS**: Some browsers require HTTPS for camera access
3. **Browser Compatibility**: Test on different browsers
4. **Lighting**: Ensure good lighting for QR code scanning

---

## Quick Test Checklist

- [ ] Dev server running with `-H 0.0.0.0`
- [ ] Found computer's IP address
- [ ] Phone on same WiFi network
- [ ] Can access `http://IP:3000` from phone
- [ ] QR scanner requests camera permission
- [ ] Player view displays correctly
- [ ] Buttons are large enough to tap
- [ ] Input fields work properly
- [ ] Can join game from phone
- [ ] Can scan QR codes
- [ ] Multiplayer sync works across devices

---

## Example IP Addresses

Your IP will look like one of these:
- `192.168.1.100`
- `192.168.0.50`
- `10.0.0.5`
- `172.16.0.10`

**Never use:**
- `127.0.0.1` (localhost - won't work from phone)
- `localhost` (won't work from phone)

---

## Multi-Device Testing

### Testing Game Flow

1. **Host Device**: Create a game session (laptop/tablet)
2. **Player Devices**: Join the session from phones
3. **Test Turn Flow**: 
   - Player 1 rolls dice
   - Player 1 moves and scans QR
   - Verify turn passes to Player 2
   - Repeat for all players

### Testing Real-time Sync

1. Open game on multiple devices
2. Perform an action on one device
3. Verify other devices update automatically
4. Test with 2-4 players simultaneously

### Testing QR Code Scanning

1. Print QR codes from `qr-codes/` directory
2. Test scanning from different angles
3. Test in different lighting conditions
4. Verify correct tile number is detected

---

## Performance Testing

- Test with 2, 3, and 4 players
- Test on slow network connections
- Test with multiple simultaneous actions
- Monitor for lag or sync issues

---

## Browser Compatibility

Tested browsers:
- ✅ Chrome (Android/iOS)
- ✅ Safari (iOS)
- ✅ Firefox (Android)
- ⚠️ Edge (may have camera issues)

---

## Common Issues

**Issue**: "Failed to fetch" errors
- **Solution**: Check network connection, verify server is running

**Issue**: Camera not opening
- **Solution**: Check browser permissions, try HTTPS (ngrok)

**Issue**: Turn not advancing
- **Solution**: Check browser console for errors, verify API calls

**Issue**: Real-time updates not syncing
- **Solution**: Check Supabase connection, verify subscriptions are active
