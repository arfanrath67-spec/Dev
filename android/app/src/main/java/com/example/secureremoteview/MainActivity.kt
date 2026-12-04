package com.example.secureremoteview
import android.Manifest
import android.app.Activity
import android.content.Context
import android.media.projection.MediaProjectionManager
import android.content.pm.PackageManager
import android.os.Bundle
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView
import androidx.activity.ComponentActivity
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.content.ContextCompat
class MainActivity:ComponentActivity(){
 private lateinit var status:TextView
 private val cameraPermission=registerForActivityResult(ActivityResultContracts.RequestPermission()){ok->status.text=if(ok)"Camera permission granted. Streaming module is not connected." else "Camera permission denied; no capture active."}
 private val screenConsent=registerForActivityResult(ActivityResultContracts.StartActivityForResult()){r->status.text=if(r.resultCode==Activity.RESULT_OK&&r.data!=null)"Screen sharing approved by owner. Connect MediaProjection to a visible foreground streaming service." else "Screen sharing not approved; no capture active."}
 override fun onCreate(savedInstanceState:Bundle?){super.onCreate(savedInstanceState)
  status=TextView(this).apply{text="No sharing active."}
  val camera=Button(this).apply{text="Start camera";setOnClickListener{if(ContextCompat.checkSelfPermission(this@MainActivity,Manifest.permission.CAMERA)==PackageManager.PERMISSION_GRANTED)status.text="Camera permission available; capture integration remains to be implemented." else cameraPermission.launch(Manifest.permission.CAMERA)}}
  val screen=Button(this).apply{text="Share screen";setOnClickListener{val mgr=getSystemService(Context.MEDIA_PROJECTION_SERVICE) as MediaProjectionManager;screenConsent.launch(mgr.createScreenCaptureIntent())}}
  val stop=Button(this).apply{text="Stop sharing";setOnClickListener{status.text="Stopped by device owner. No capture service is running in this starter."}}
  setContentView(LinearLayout(this).apply{orientation=LinearLayout.VERTICAL;setPadding(32,48,32,32);addView(status);addView(camera);addView(screen);addView(stop)})
 }
}