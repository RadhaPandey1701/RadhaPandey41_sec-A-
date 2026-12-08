
import React, { useEffect, useRef, useState } from "react";
import "./App.css";

function App() {
  const [products, setProducts] = useState([]);
  const [skip, setSkip] = useState(0);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState("");

  const observerRef = useRef(null);
  const loadingRef = useRef(false);
  const limit = 10;

  // Fetch products from paginated API
  useEffect(() => {
    const controller = new AbortController();

    async function fetchProducts() {
      if (!hasMore || loadingRef.current) return;

      loadingRef.current = true;
      setLoading(true);
      setError("");

      try {
        const response = await fetch(
          `https://dummyjson.com/products?limit=${limit}&skip=${skip}`,
          { signal: controller.signal }
        );

        if (!response.ok) {
          throw new Error("Failed to fetch products");
        }

        const data = await response.json();

        setProducts((previous) => [
          ...previous,
          ...data.products
        ]);

        setHasMore(skip + data.products.length < data.total);
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          loadingRef.current = false;
          setLoading(false);
        }
      }
    }

    fetchProducts();

    return () => controller.abort();
  }, [skip]);

  // Observe the last element
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (
          entries[0].isIntersecting &&
          !loadingRef.current &&
          hasMore
        ) {
          loadingRef.current = true;
          setSkip((previous) => previous + limit);
        }
      },
      { threshold: 0.5 }
    );

    const currentElement = observerRef.current;

    if (currentElement) {
      observer.observe(currentElement);
    }

    return () => observer.disconnect();
  }, [hasMore, loading]);

  return (
    <div className="container">
      <h1>Infinite Scroll Product List</h1>

      <div className="product-grid">
        {products.map((product) => (
          <div className="product-card" key={product.id}>
            <img src={product.thumbnail} alt={product.title} />
            <h3>{product.title}</h3>
            <p>Price: ${product.price}</p>
          </div>
        ))}
      </div>

      {loading && <h3>Loading products...</h3>}

      {error && (
        <div>
          <p>{error}</p>
          <button onClick={() => setSkip((value) => value)}>
            Retry
          </button>
        </div>
      )}

      {!hasMore && (
        <h3>You have reached the end of the list!</h3>
      )}

      <div ref={observerRef} className="observer"></div>
    </div>
  );
}

export default App;
