import '../App.css'
import Webcam from "react-webcam";
import * as Vision from '@mediapipe/tasks-vision'
import { useCallback, useEffect, useRef, useState } from 'react';

const MODEL_ASSET_PATH = "/pose_landmarker_lite.task";

function Camara () {
    const webcamRef = useRef<Webcam>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const drawingUtilsRef = useRef<Vision.DrawingUtils | null>(null);
    const landmarkerRef = useRef<Vision.PoseLandmarker | null>(null);
    const [loaded, setloaded] = useState(false);
    const lasrVideoTimeRef = useRef(-1);

    const createPoseLandmarker = useCallback(async () => {
        const filesetResolver = await Vision.FilesetResolver.forVisionTasks("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0/wasm");
        const poseLandmarker = await Vision.PoseLandmarker.createFromOptions(filesetResolver,{baseOptions:{
        modelAssetPath: MODEL_ASSET_PATH,
        delegate: "GPU"
    },
    runningMode: "VIDEO",
    numPoses: 1
        });
    landmarkerRef.current = poseLandmarker;
    setloaded(true);
    console.log("PoseLandmarker inicializado");
    },[]);

    const detectPose = useCallback(()=>{
        const video = webcamRef.current?.video;
        const canvas = canvasRef.current;
        const PoseLandmarker = landmarkerRef.current;
        if(!video || !canvas || !PoseLandmarker){
            window.requestAnimationFrame(detectPose);
            return;
        }
        const canvasCtx = canvas.getContext('2d');
        if(!canvasCtx) return;
        
        if(!drawingUtilsRef.current){
            drawingUtilsRef.current = new Vision.DrawingUtils(canvasCtx);
        }
        const drawingUtils = drawingUtilsRef.current;
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        let startTimeMs = performance.now();
        if(startTimeMs !== lasrVideoTimeRef.current){
            PoseLandmarker.detectForVideo(video,startTimeMs,(result)=>{
                canvasCtx.save();
                canvasCtx.clearRect(0,0,canvas.width,canvas.height);
                if(result.landmarks){
                    for(const landmarks of result.landmarks){
                        drawingUtils.drawConnectors(landmarks,Vision.PoseLandmarker.POSE_CONNECTIONS,{color: '#00FF00', lineWidth: 4});
                        drawingUtils.drawLandmarks(landmarks,{
                            color: '#FF0000',
                            lineWidth: 2,
                            radius: 4
                        })
                    }
                }
                canvasCtx.restore();
            })
            lasrVideoTimeRef.current = startTimeMs;
        }
        window.requestAnimationFrame(detectPose);
    },[])

    useEffect(()=>{
        createPoseLandmarker();
    },[createPoseLandmarker])

    useEffect(()=>{
        if(loaded){
            window.requestAnimationFrame(detectPose);
        }
    },[loaded,detectPose])

    return (
        <div style={{ position: 'relative', width: 600, height: 600 }}>
            <Webcam 
                ref={webcamRef}
                audio={false}
                height={600}
                width={600}
                className="camara"
                style={{
                    transform: 'rotate(90deg) scaleX(-1)'
                }}
                mirrored={true} 
            />
            <canvas
                ref={canvasRef}
                className="camara"
                style={{ 
                    position: 'absolute', 
                    top: 0, 
                    left: 0, 
                    zIndex: 10,
                    width: 600,
                    height: 600,
                    transform: ' rotate(90deg)'
                }}
            />
            {!loaded && (
                <div style={{ position: 'absolute', zIndex: 20, color: 'white', background: 'rgba(0,0,0,0.5)', padding: '10px' }}>
                    Cargando modelo de IA...
                </div>
            )}
        </div>
);
}
export default Camara;

