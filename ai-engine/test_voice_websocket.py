import asyncio
import json
import sounddevice as sd
import numpy as np
import websockets

URI = "ws://127.0.0.1:8000/ws/voice-interview"

SAMPLE_RATE = 16000
MIC_DEVICE = 1

OUTPUT_RATE = 24000
OUTPUT_DEVICE = None


async def test_voice_websocket():

    try:
        async with websockets.connect(URI, max_size=None) as websocket:

            await websocket.send(json.dumps({
                "role": "Python Developer",
                "experience": "Fresher",
                "difficulty": "Easy",
                "resume_analysis": None
            }))

            print("Connected to Gemini Live.")

            audio_queue = asyncio.Queue()
            loop = asyncio.get_running_loop()

            def microphone_callback(indata, frames, time, status):
                if status:
                    print("Mic status:", status)

                audio = (indata[:, 0] * 32767).astype(np.int16)
                loop.call_soon_threadsafe(
                    audio_queue.put_nowait,
                    audio.tobytes()
                )

            mic = sd.InputStream(
                device=MIC_DEVICE,
                samplerate=SAMPLE_RATE,
                channels=1,
                dtype="float32",
                blocksize=1600,
                callback=microphone_callback
            )

            mic.start()

            async def send_microphone_audio():
                while True:
                    audio_data = await audio_queue.get()
                    await websocket.send(audio_data)

            async def receive_gemini():

                audio_chunks = []
            
                while True:
                    message = await websocket.recv()
            
                    if isinstance(message, bytes):
                        continue
                    
                    data = json.loads(message)
                    msg_type = data.get("type")
            
                    if msg_type == "connected":
                        print("Gemini session established.")
            
                    elif msg_type == "ai_transcription":
                        print("AI:", data["text"])
            
                    elif msg_type == "user_transcription":
                        print("YOU:", data["text"])
            
                    elif msg_type == "audio":
                        import base64
            
                        audio_bytes = base64.b64decode(data["data"])
            
                        if len(audio_bytes) > 2:
                            audio_array = np.frombuffer(
                                audio_bytes,
                                dtype=np.int16
                            )
            
                            audio_chunks.append(audio_array)
            
                    elif msg_type == "turn_complete":
                        print("AI finished speaking. Playing voice...")
            
                        if audio_chunks:
                            complete_audio = np.concatenate(audio_chunks)
            
                            sd.stop()
            
                            sd.play(
                                complete_audio,
                                samplerate=24000,
                                blocking=True
                            )
            
                            print("AI voice playback completed.")
            
                            audio_chunks.clear()
            
                    elif msg_type == "interrupted":
                        print("AI interrupted.")
                        audio_chunks.clear()
                        sd.stop()
            
                    elif msg_type == "error":
                        print("SERVER ERROR:", data["message"])
                        return

            sender = asyncio.create_task(send_microphone_audio())
            receiver = asyncio.create_task(receive_gemini())

            print("Speak into your microphone.")
            print("Use headphones to avoid audio feedback.")

            try:
                await receiver
            finally:
                sender.cancel()
                receiver.cancel()

                await asyncio.gather(
                    sender,
                    receiver,
                    return_exceptions=True
                )

                mic.stop()
                mic.close()
                sd.stop()

    except KeyboardInterrupt:
        print("\nTest stopped by user.")

    except Exception as error:
        print("Test Error:", repr(error))


if __name__ == "__main__":
    asyncio.run(test_voice_websocket())