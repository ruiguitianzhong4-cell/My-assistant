// Unity が無い環境で、ゲームのコードがコンパイルできるかだけを確かめるための、ごく簡単な代役(中身は空)
#pragma warning disable
using System;
using System.Collections.Generic;
namespace UnityEngine.Events { public delegate void UnityAction(); }
namespace UnityEngine
{
    public enum RuntimeInitializeLoadType { AfterSceneLoad, BeforeSceneLoad }
    public class RuntimeInitializeOnLoadMethodAttribute : Attribute { public RuntimeInitializeOnLoadMethodAttribute(RuntimeInitializeLoadType t) { } }
    public struct Vector2 { public float x, y; public Vector2(float x, float y) { this.x = x; this.y = y; } public static Vector2 zero, one; }
    public struct Vector3 { public float x, y, z; public Vector3(float x, float y, float z) { this.x = x; this.y = y; this.z = z; } public static Vector3 operator +(Vector3 a, Vector3 b) => a; public static Vector3 operator *(Vector3 a, float b) => a; }
    public struct Vector4 { public Vector4(float x, float y, float z, float w) { } }
    public struct Color { public float r, g, b, a; public Color(float r, float g, float b, float a = 1) { this.r = r; this.g = g; this.b = b; this.a = a; } public static Color white; }
    public struct Color32 { public Color32(byte r, byte g, byte b, byte a) { } public static implicit operator Color32(Color c) => default; }
    public struct Rect { public float xMin, yMin, xMax, yMax, width, height; public Rect(float x, float y, float w, float h) { xMin = x; yMin = y; width = w; height = h; xMax = x + w; yMax = y + h; } }
    public static class Mathf
    {
        public static float Max(float a, float b) => a > b ? a : b; public static int Max(int a, int b) => a > b ? a : b;
        public static float Min(float a, float b) => a < b ? a : b; public static int Min(int a, int b) => a < b ? a : b;
        public static float Abs(float a) => Math.Abs(a); public static float Sqrt(float a) => (float)Math.Sqrt(a);
        public static float Clamp(float v, float a, float b) => v; public static int Clamp(int v, int a, int b) => v; public static float Clamp01(float v) => v;
        public static int RoundToInt(float v) => 0; public static int FloorToInt(float v) => 0; public static int CeilToInt(float v) => 0; public static float PingPong(float t, float l) => 0;
    }
    public static class Time { public static float unscaledDeltaTime, unscaledTime; }
    public static class Screen { public static int width, height; }
    public static class Application { public static int targetFrameRate; }
    public static class PlayerPrefs { public static int GetInt(string k, int d) => d; public static void SetInt(string k, int v) { } public static string GetString(string k, string d) => d; public static void SetString(string k, string v) { } public static void Save() { } }
    public static class ColorUtility { public static bool TryParseHtmlString(string s, out Color c) { c = default; return true; } }
    public static class Resources { public static T Load<T>(string p) where T : Object => null; }
    public class Object { public string name; public static void Destroy(Object o) { } public static void DontDestroyOnLoad(Object o) { } public static implicit operator bool(Object o) => o != null; }
    public class Component : Object { public GameObject gameObject; public Transform transform; public T GetComponent<T>() => default; public string tag; }
    public class Behaviour : Component { public bool enabled; }
    public class MonoBehaviour : Behaviour { }
    public class GameObject : Object
    {
        public GameObject(string n, params Type[] t) { } public Transform transform; public bool activeSelf;
        public T AddComponent<T>() where T : Component => null; public Component AddComponent(Type t) => null; public void SetActive(bool b) { } public T GetComponent<T>() => default;
    }
    public class Transform : Component, System.Collections.IEnumerable
    {
        public Vector3 position;
        public int childCount; public Transform parent; public Transform GetChild(int i) => null; public void SetParent(Transform p, bool w) { } public void SetAsLastSibling() { }
        public System.Collections.IEnumerator GetEnumerator() => null;
    }
    public class RectTransform : Transform { public Vector2 anchorMin, anchorMax, pivot, sizeDelta, anchoredPosition, offsetMin, offsetMax; public Rect rect; public void GetWorldCorners(Vector3[] c) { } }
    public enum CameraClearFlags { SolidColor }
    public class Camera : Behaviour { public static Camera main; public bool orthographic; public CameraClearFlags clearFlags; public Color backgroundColor; }
    public class Font : Object { }
    public enum TextureFormat { RGBA32 } public enum TextureWrapMode { Clamp } public enum FilterMode { Bilinear } public enum SpriteMeshType { FullRect }
    public class Texture2D : Object { public Texture2D(int w, int h, TextureFormat f, bool m) { } public TextureWrapMode wrapMode; public FilterMode filterMode; public void SetPixels32(Color32[] p) { } public void Apply() { } }
    public class Sprite : Object { public static Sprite Create(Texture2D t, Rect r, Vector2 p, float ppu, uint ex, SpriteMeshType m, Vector4 b) => null; }
    public class AudioClip : Object { public static AudioClip Create(string n, int len, int ch, int f, bool s) => null; public bool SetData(float[] d, int o) => true; }
    public class AudioSource : Behaviour { public bool playOnAwake; public void PlayOneShot(AudioClip c) { } }
    public enum RenderMode { ScreenSpaceOverlay }
    public class CanvasRenderer : Component { }
    public class Canvas : Behaviour { public bool pixelPerfect; public RenderMode renderMode; public float scaleFactor; }
    public enum TextAnchor { UpperLeft, UpperCenter, MiddleLeft, MiddleCenter }
    public class CanvasGroup : Behaviour { public float alpha; }
    public class RectOffset { public RectOffset(int l, int r, int t, int b) { } }
    public static class RectTransformUtility { public static bool ScreenPointToLocalPointInRectangle(RectTransform r, Vector2 s, Camera c, out Vector2 l) { l = default; return true; } }
    public struct UIVertex { public Vector3 position; public Color32 color; public static UIVertex simpleVert; }
}
namespace UnityEngine.EventSystems
{
    public class UIBehaviour : MonoBehaviour { }
    public class EventSystem : UIBehaviour { public static EventSystem current; }
    public class StandaloneInputModule : UIBehaviour { }
    public class PointerEventData { public Vector2 position; public Camera pressEventCamera; }
    public interface IPointerDownHandler { void OnPointerDown(PointerEventData e); }
}
namespace UnityEngine.UI
{
    using UnityEngine.Events;
    public class CanvasScaler : MonoBehaviour { public enum ScaleMode { ScaleWithScreenSize } public ScaleMode uiScaleMode; public Vector2 referenceResolution; public float matchWidthOrHeight; }
    public class GraphicRaycaster : MonoBehaviour { }
    public class Graphic : MonoBehaviour { protected virtual void OnEnable() { } public Color color; public bool raycastTarget; public RectTransform rectTransform; public void SetVerticesDirty() { } protected virtual void OnPopulateMesh(VertexHelper vh) { } }
    public class MaskableGraphic : Graphic { }
    public class VertexHelper { public void Clear() { } public void AddUIVertexTriangleStream(List<UIVertex> v) { } }
    public class Image : MaskableGraphic { public enum Type { Simple, Sliced } public Sprite sprite; public Type type; }
    public enum HorizontalWrapMode { Wrap, Overflow } public enum VerticalWrapMode { Truncate, Overflow }
    public class Text : MaskableGraphic { public Font font; public int fontSize; public TextAnchor alignment; public string text; public bool supportRichText; public HorizontalWrapMode horizontalOverflow; public VerticalWrapMode verticalOverflow; public float lineSpacing; }
    public class Outline : MonoBehaviour { public Color effectColor; public Vector2 effectDistance; }
    public class ButtonClickedEvent { public void AddListener(UnityAction a) { } }
    public struct ColorBlock { public Color pressedColor; }
    public class Button : MonoBehaviour { public Graphic targetGraphic; public ColorBlock colors; public ButtonClickedEvent onClick; public bool interactable; }
    public class LayoutElement : MonoBehaviour { public float minHeight, preferredHeight, flexibleHeight, minWidth, preferredWidth, flexibleWidth; public bool ignoreLayout; }
    public class LayoutGroup : MonoBehaviour { public RectOffset padding; public TextAnchor childAlignment; }
    public class HorizontalOrVerticalLayoutGroup : LayoutGroup { public float spacing; public bool childControlWidth, childControlHeight, childForceExpandWidth, childForceExpandHeight; }
    public class HorizontalLayoutGroup : HorizontalOrVerticalLayoutGroup { }
    public class VerticalLayoutGroup : HorizontalOrVerticalLayoutGroup { }
    public class GridLayoutGroup : LayoutGroup { public enum Constraint { FixedColumnCount } public Vector2 cellSize, spacing; public Constraint constraint; public int constraintCount; }
    public class ContentSizeFitter : MonoBehaviour { public enum FitMode { PreferredSize } public FitMode verticalFit; }
    public class RectMask2D : MonoBehaviour { }
    public class ScrollRect : MonoBehaviour { public enum MovementType { Clamped } public bool horizontal; public MovementType movementType; public float scrollSensitivity, verticalNormalizedPosition; public RectTransform viewport, content; }
}
