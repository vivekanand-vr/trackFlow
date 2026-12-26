import { requireNativeModule } from 'expo';

// Android only. See android/src/main/java/com/trackflow/files/TrackFlowFilesModule.kt.
export default requireNativeModule('TrackFlowFiles');
